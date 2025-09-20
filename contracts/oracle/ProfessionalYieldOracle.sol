// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title ProfessionalYieldOracle
 * @notice Enhanced oracle with proper request/response flow for DeFi yield data
 * @dev Implements professional oracle request pattern with callbacks
 */

interface IYieldDataCallback {
    function fulfillYieldRequest(
        bytes32 requestId,
        string memory protocol,
        uint256 apy,
        uint256 tvl,
        uint8 riskScore
    ) external;
}

contract ProfessionalYieldOracle is Ownable, ReentrancyGuard {
    
    // Events
    event YieldDataRequested(
        bytes32 indexed requestId,
        address indexed requester,
        string protocol,
        uint256 timestamp
    );
    
    event YieldDataFulfilled(
        bytes32 indexed requestId,
        string indexed protocol,
        uint256 apy,
        uint256 tvl,
        uint8 riskScore,
        address fulfiller
    );
    
    event OracleAdded(address indexed oracle, string name);
    event OracleRemoved(address indexed oracle);
    
    // Structs
    struct YieldRequest {
        bytes32 id;
        address requester;
        string protocol;
        uint256 timestamp;
        bool fulfilled;
        address callbackContract;
        bytes4 callbackFunction;
    }
    
    struct YieldData {
        string protocol;
        uint256 apy; // Basis points (500 = 5%)
        uint256 tvl; // USD value scaled by 1e18
        uint8 riskScore; // 1-5 scale
        uint256 lastUpdated;
        address dataSource;
        bool isVerified; // True if from FDC
    }
    
    // State variables
    mapping(bytes32 => YieldRequest) public requests;
    mapping(string => YieldData) public yieldData;
    mapping(address => bool) public authorizedOracles;
    mapping(address => string) public oracleNames;
    
    bytes32[] public pendingRequests;
    string[] public supportedProtocols;
    
    uint256 public requestFee = 0.001 ether; // Fee for oracle requests
    uint256 public constant MAX_REQUEST_AGE = 1 hours;
    uint256 private requestNonce = 0;
    
    constructor() {}
    
    /**
     * @notice Add an authorized oracle
     * @param oracle Address of the oracle
     * @param name Human-readable name for the oracle
     */
    function addOracle(address oracle, string memory name) external onlyOwner {
        require(oracle != address(0), "Invalid oracle address");
        require(!authorizedOracles[oracle], "Oracle already authorized");
        
        authorizedOracles[oracle] = true;
        oracleNames[oracle] = name;
        
        emit OracleAdded(oracle, name);
    }
    
    /**
     * @notice Remove an authorized oracle
     * @param oracle Address of the oracle to remove
     */
    function removeOracle(address oracle) external onlyOwner {
        require(authorizedOracles[oracle], "Oracle not authorized");
        
        authorizedOracles[oracle] = false;
        delete oracleNames[oracle];
        
        emit OracleRemoved(oracle);
    }
    
    /**
     * @notice Request yield data for a protocol
     * @param protocol Protocol name (e.g., "Aave", "Compound")
     * @param callbackContract Contract to call when data is ready
     * @param callbackFunction Function selector to call
     * @return requestId Unique identifier for this request
     */
    function requestYieldData(
        string memory protocol,
        address callbackContract,
        bytes4 callbackFunction
    ) external payable nonReentrant returns (bytes32) {
        require(msg.value >= requestFee, "Insufficient fee");
        require(bytes(protocol).length > 0, "Protocol name required");
        require(callbackContract != address(0), "Callback contract required");
        
        // Generate unique request ID
        bytes32 requestId = keccak256(
            abi.encodePacked(
                msg.sender,
                protocol,
                block.timestamp,
                requestNonce++
            )
        );
        
        // Store request
        requests[requestId] = YieldRequest({
            id: requestId,
            requester: msg.sender,
            protocol: protocol,
            timestamp: block.timestamp,
            fulfilled: false,
            callbackContract: callbackContract,
            callbackFunction: callbackFunction
        });
        
        pendingRequests.push(requestId);
        
        emit YieldDataRequested(requestId, msg.sender, protocol, block.timestamp);
        
        return requestId;
    }
    
    /**
     * @notice Fulfill a yield data request (called by authorized oracles)
     * @param requestId The request to fulfill
     * @param apy Annual Percentage Yield in basis points
     * @param tvl Total Value Locked in USD (scaled by 1e18)
     * @param riskScore Risk score from 1-5
     * @param isVerified Whether data comes from verified source (FDC)
     */
    function fulfillYieldRequest(
        bytes32 requestId,
        uint256 apy,
        uint256 tvl,
        uint8 riskScore,
        bool isVerified
    ) external nonReentrant {
        require(authorizedOracles[msg.sender], "Not authorized oracle");
        require(requests[requestId].id == requestId, "Request not found");
        require(!requests[requestId].fulfilled, "Request already fulfilled");
        require(
            block.timestamp - requests[requestId].timestamp <= MAX_REQUEST_AGE,
            "Request expired"
        );
        require(apy <= 50000, "APY too high (max 500%)");
        require(riskScore >= 1 && riskScore <= 5, "Invalid risk score");
        
        YieldRequest storage request = requests[requestId];
        
        // Update yield data
        yieldData[request.protocol] = YieldData({
            protocol: request.protocol,
            apy: apy,
            tvl: tvl,
            riskScore: riskScore,
            lastUpdated: block.timestamp,
            dataSource: msg.sender,
            isVerified: isVerified
        });
        
        // Mark as fulfilled
        request.fulfilled = true;
        
        // Remove from pending requests
        _removePendingRequest(requestId);
        
        // Callback to requester
        try IYieldDataCallback(request.callbackContract).fulfillYieldRequest(
            requestId,
            request.protocol,
            apy,
            tvl,
            riskScore
        ) {} catch {
            // Callback failed, but data is still stored
        }
        
        emit YieldDataFulfilled(
            requestId,
            request.protocol,
            apy,
            tvl,
            riskScore,
            msg.sender
        );
    }
    
    /**
     * @notice Get yield data for a protocol
     * @param protocol Protocol name
     * @return Yield data struct
     */
    function getYieldData(string memory protocol) external view returns (YieldData memory) {
        return yieldData[protocol];
    }
    
    /**
     * @notice Get all pending requests
     * @return Array of pending request IDs
     */
    function getPendingRequests() external view returns (bytes32[] memory) {
        return pendingRequests;
    }
    
    /**
     * @notice Check if data is fresh (within 1 hour)
     * @param protocol Protocol name
     * @return True if data is fresh
     */
    function isDataFresh(string memory protocol) external view returns (bool) {
        return (block.timestamp - yieldData[protocol].lastUpdated) <= MAX_REQUEST_AGE;
    }
    
    /**
     * @notice Set request fee (only owner)
     * @param newFee New fee in wei
     */
    function setRequestFee(uint256 newFee) external onlyOwner {
        requestFee = newFee;
    }
    
    /**
     * @notice Withdraw accumulated fees (only owner)
     */
    function withdrawFees() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No fees to withdraw");
        
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Withdrawal failed");
    }
    
    /**
     * @notice Remove a request from pending array
     * @param requestId Request ID to remove
     */
    function _removePendingRequest(bytes32 requestId) internal {
        for (uint256 i = 0; i < pendingRequests.length; i++) {
            if (pendingRequests[i] == requestId) {
                pendingRequests[i] = pendingRequests[pendingRequests.length - 1];
                pendingRequests.pop();
                break;
            }
        }
    }
    
    /**
     * @notice Emergency function to clean expired requests
     */
    function cleanExpiredRequests() external {
        uint256 i = 0;
        while (i < pendingRequests.length) {
            bytes32 requestId = pendingRequests[i];
            if (block.timestamp - requests[requestId].timestamp > MAX_REQUEST_AGE) {
                // Remove expired request
                pendingRequests[i] = pendingRequests[pendingRequests.length - 1];
                pendingRequests.pop();
            } else {
                i++;
            }
        }
    }
}
