// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title FDCYieldOracle
 * @notice Flare Data Connector integration for verified DeFi yield data
 * @dev Stores cryptographically verified yield data from external APIs
 */

// Simplified FDC interfaces for our demo (would import from Flare periphery contracts in production)
interface IWeb2JsonVerification {
    struct Proof {
        bytes32[] merkleProof;
        ResponseData data;
    }
    
    struct ResponseData {
        string attestationType;
        string sourceId;
        uint256 votingRound;
        uint256 lowestUsedTimestamp;
        ResponseBody responseBody;
    }
    
    struct ResponseBody {
        bytes abiEncodedData;
        string url;
    }
}

interface IFdcVerification {
    function verifyWeb2Json(IWeb2JsonVerification.Proof calldata _proof) external view returns (bool);
}

/**
 * @notice Verified yield data structure
 */
struct VerifiedYieldData {
    string protocol;
    uint256 apy; // APY in basis points (e.g., 500 = 5%)
    uint256 tvl; // Total Value Locked in USD (scaled by 1e18)
    uint8 riskScore; // Risk score 1-5
    uint256 timestamp;
    bool isVerified; // True if data came through FDC
    address verifier; // Address that provided the verification
}

/**
 * @notice Raw API response structure for decoding FDC proofs
 */
struct APIResponseData {
    string protocol;
    uint256 value; // Generic value field (APY, price, etc.)
    int256 change24h; // 24h change in basis points
    uint256 timestamp;
}

contract FDCYieldOracle is Ownable, ReentrancyGuard {
    
    // Events
    event YieldDataUpdated(
        string indexed protocol, 
        uint256 apy, 
        uint256 tvl, 
        uint8 riskScore,
        bool isVerified,
        address verifier
    );
    
    event FDCProofVerified(
        string indexed protocol,
        bytes32 proofHash,
        uint256 votingRound
    );
    
    // State variables
    mapping(string => VerifiedYieldData) public yieldData;
    mapping(bytes32 => bool) public usedProofs; // Prevent proof replay
    
    string[] public supportedProtocols;
    address public fdcVerificationContract;
    
    // Configuration
    uint256 public constant MAX_DATA_AGE = 1 hours; // Maximum age for yield data
    uint256 public constant BASIS_POINTS = 10000; // 100% = 10000 basis points
    
    constructor() {}
    
    /**
     * @notice Set the FDC verification contract address
     * @param _fdcVerification Address of the FDC verification contract
     */
    function setFdcVerificationContract(address _fdcVerification) external onlyOwner {
        fdcVerificationContract = _fdcVerification;
    }
    
    /**
     * @notice Update yield data using FDC cryptographic proof
     * @param _proof FDC proof containing verified external data
     */
    function updateYieldDataWithProof(
        IWeb2JsonVerification.Proof calldata _proof
    ) external nonReentrant {
        require(fdcVerificationContract != address(0), "FDC verification contract not set");
        
        // Verify the FDC proof
        bool isValid = IFdcVerification(fdcVerificationContract).verifyWeb2Json(_proof);
        require(isValid, "Invalid FDC proof");
        
        // Generate proof hash to prevent replay
        bytes32 proofHash = keccak256(abi.encode(_proof.merkleProof, _proof.data.votingRound));
        require(!usedProofs[proofHash], "Proof already used");
        usedProofs[proofHash] = true;
        
        // Decode the verified data
        APIResponseData memory apiData = abi.decode(
            _proof.data.responseBody.abiEncodedData,
            (APIResponseData)
        );
        
        // Store the verified yield data
        _updateYieldData(
            apiData.protocol,
            apiData.value, // APY in basis points
            0, // TVL - would need separate API call
            2, // Default risk score - would be calculated
            true, // isVerified = true for FDC data
            msg.sender
        );
        
        emit FDCProofVerified(apiData.protocol, proofHash, _proof.data.votingRound);
    }
    
    /**
     * @notice Update yield data manually (for demo/fallback purposes)
     * @param protocol Protocol name (e.g., "Aave", "Compound")
     * @param apy Annual Percentage Yield in basis points
     * @param tvl Total Value Locked in USD (scaled by 1e18)
     * @param riskScore Risk score from 1-5
     */
    function updateYieldDataManual(
        string memory protocol,
        uint256 apy,
        uint256 tvl,
        uint8 riskScore
    ) external onlyOwner {
        _updateYieldData(protocol, apy, tvl, riskScore, false, msg.sender);
    }
    
    /**
     * @notice Internal function to update yield data
     */
    function _updateYieldData(
        string memory protocol,
        uint256 apy,
        uint256 tvl,
        uint8 riskScore,
        bool isVerified,
        address verifier
    ) internal {
        require(bytes(protocol).length > 0, "Protocol name cannot be empty");
        require(apy <= 50000, "APY cannot exceed 500%"); // Sanity check
        require(riskScore >= 1 && riskScore <= 5, "Risk score must be 1-5");
        
        // Add to supported protocols if new
        if (yieldData[protocol].timestamp == 0) {
            supportedProtocols.push(protocol);
        }
        
        // Update the yield data
        yieldData[protocol] = VerifiedYieldData({
            protocol: protocol,
            apy: apy,
            tvl: tvl,
            riskScore: riskScore,
            timestamp: block.timestamp,
            isVerified: isVerified,
            verifier: verifier
        });
        
        emit YieldDataUpdated(protocol, apy, tvl, riskScore, isVerified, verifier);
    }
    
    /**
     * @notice Get yield data for a specific protocol
     * @param protocol Protocol name
     * @return Yield data struct
     */
    function getYieldData(string memory protocol) external view returns (VerifiedYieldData memory) {
        return yieldData[protocol];
    }
    
    /**
     * @notice Get all supported protocols
     * @return Array of protocol names
     */
    function getSupportedProtocols() external view returns (string[] memory) {
        return supportedProtocols;
    }
    
    /**
     * @notice Check if yield data is fresh (within MAX_DATA_AGE)
     * @param protocol Protocol name
     * @return True if data is fresh
     */
    function isDataFresh(string memory protocol) external view returns (bool) {
        return (block.timestamp - yieldData[protocol].timestamp) <= MAX_DATA_AGE;
    }
    
    /**
     * @notice Get the best yield for a given risk profile
     * @param maxRiskScore Maximum acceptable risk score
     * @param minTvl Minimum TVL requirement
     * @return protocol Best protocol name
     * @return apy Best APY
     * @return riskScore Risk score of best protocol
     */
    function getBestYieldForRisk(
        uint8 maxRiskScore,
        uint256 minTvl
    ) external view returns (string memory protocol, uint256 apy, uint8 riskScore) {
        uint256 bestApy = 0;
        string memory bestProtocol;
        uint8 bestRiskScore = 0;
        
        for (uint256 i = 0; i < supportedProtocols.length; i++) {
            VerifiedYieldData memory data = yieldData[supportedProtocols[i]];
            
            // Check if data meets criteria and is fresh
            if (data.riskScore <= maxRiskScore && 
                data.tvl >= minTvl &&
                (block.timestamp - data.timestamp) <= MAX_DATA_AGE &&
                data.apy > bestApy) {
                
                bestApy = data.apy;
                bestProtocol = data.protocol;
                bestRiskScore = data.riskScore;
            }
        }
        
        return (bestProtocol, bestApy, bestRiskScore);
    }
    
    /**
     * @notice Get all fresh yield data
     * @return protocols Array of protocol names
     * @return apys Array of APYs
     * @return tvls Array of TVLs  
     * @return riskScores Array of risk scores
     * @return verificationStatus Array of verification status
     */
    function getAllFreshYields() external view returns (
        string[] memory protocols,
        uint256[] memory apys,
        uint256[] memory tvls,
        uint8[] memory riskScores,
        bool[] memory verificationStatus
    ) {
        uint256 freshCount = 0;
        
        // Count fresh data
        for (uint256 i = 0; i < supportedProtocols.length; i++) {
            if ((block.timestamp - yieldData[supportedProtocols[i]].timestamp) <= MAX_DATA_AGE) {
                freshCount++;
            }
        }
        
        // Allocate arrays
        protocols = new string[](freshCount);
        apys = new uint256[](freshCount);
        tvls = new uint256[](freshCount);
        riskScores = new uint8[](freshCount);
        verificationStatus = new bool[](freshCount);
        
        // Populate arrays
        uint256 index = 0;
        for (uint256 i = 0; i < supportedProtocols.length; i++) {
            VerifiedYieldData memory data = yieldData[supportedProtocols[i]];
            if ((block.timestamp - data.timestamp) <= MAX_DATA_AGE) {
                protocols[index] = data.protocol;
                apys[index] = data.apy;
                tvls[index] = data.tvl;
                riskScores[index] = data.riskScore;
                verificationStatus[index] = data.isVerified;
                index++;
            }
        }
        
        return (protocols, apys, tvls, riskScores, verificationStatus);
    }
}
