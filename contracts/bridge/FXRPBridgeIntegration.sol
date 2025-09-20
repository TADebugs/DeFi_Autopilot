// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title FXRPBridgeIntegration
 * @notice Integrates FXRP (wrapped XRP on Flare) for cross-chain yield optimization
 * @dev Handles FXRP wrapping/unwrapping for DeFi portfolio management
 */

interface IFAssetManager {
    function mint(uint256 lots, address receiver) external payable;
    function redeem(uint256 lots, address receiver) external;
    function getCollateralRatio() external view returns (uint256);
    function getLotSize() external view returns (uint256);
}

interface IFXRP is IERC20 {
    function mint(address to, uint256 amount) external;
    function burn(uint256 amount) external;
}

contract FXRPBridgeIntegration is Ownable, ReentrancyGuard {
    
    // Events
    event XRPWrapped(
        address indexed user,
        uint256 xrpAmount,
        uint256 fxrpAmount,
        bytes32 indexed txHash
    );
    
    event FXRPUnwrapped(
        address indexed user,
        uint256 fxrpAmount,
        uint256 xrpAmount,
        address xrpDestination
    );
    
    event CollateralDeposited(
        address indexed user,
        uint256 amount,
        uint256 collateralRatio
    );
    
    event YieldOptimizationExecuted(
        address indexed user,
        uint256 fxrpAmount,
        string targetProtocol,
        uint256 expectedYield
    );
    
    // State variables
    IFXRP public fxrpToken;
    IFAssetManager public fAssetManager;
    
    mapping(address => uint256) public userCollateral;
    mapping(address => uint256) public userFXRPBalance;
    mapping(bytes32 => bool) public processedXRPTxs;
    
    uint256 public constant MIN_COLLATERAL_RATIO = 150; // 150%
    uint256 public constant BASIS_POINTS = 10000;
    
    // Bridge configuration
    struct BridgeConfig {
        uint256 minWrapAmount; // Minimum XRP to wrap
        uint256 maxWrapAmount; // Maximum XRP to wrap
        uint256 bridgeFee; // Fee in basis points
        bool bridgeActive; // Emergency pause
    }
    
    BridgeConfig public bridgeConfig;
    
    constructor(address _fxrpToken, address _fAssetManager) {
        fxrpToken = IFXRP(_fxrpToken);
        fAssetManager = IFAssetManager(_fAssetManager);
        
        // Initialize bridge configuration
        bridgeConfig = BridgeConfig({
            minWrapAmount: 10 * 1e6, // 10 XRP (XRP has 6 decimals)
            maxWrapAmount: 100000 * 1e6, // 100,000 XRP
            bridgeFee: 10, // 0.1%
            bridgeActive: true
        });
    }
    
    /**
     * @notice Wrap XRP to FXRP for DeFi yield optimization
     * @param xrpAmount Amount of XRP to wrap (6 decimals)
     * @param xrpTxHash XRP transaction hash as proof
     * @param collateralAmount Additional collateral to deposit
     */
    function wrapXRPToFXRP(
        uint256 xrpAmount,
        bytes32 xrpTxHash,
        uint256 collateralAmount
    ) external payable nonReentrant {
        require(bridgeConfig.bridgeActive, "Bridge is paused");
        require(xrpAmount >= bridgeConfig.minWrapAmount, "Amount too small");
        require(xrpAmount <= bridgeConfig.maxWrapAmount, "Amount too large");
        require(!processedXRPTxs[xrpTxHash], "Transaction already processed");
        require(msg.value >= collateralAmount, "Insufficient collateral sent");
        
        // Mark transaction as processed
        processedXRPTxs[xrpTxHash] = true;
        
        // Calculate bridge fee
        uint256 fee = (xrpAmount * bridgeConfig.bridgeFee) / BASIS_POINTS;
        uint256 netXRPAmount = xrpAmount - fee;
        
        // Convert XRP amount to FXRP (1:1 ratio, but different decimals)
        uint256 fxrpAmount = netXRPAmount * 1e12; // XRP 6 decimals -> FXRP 18 decimals
        
        // Update user balances
        userCollateral[msg.sender] += collateralAmount;
        userFXRPBalance[msg.sender] += fxrpAmount;
        
        // Mint FXRP tokens
        fxrpToken.mint(msg.sender, fxrpAmount);
        
        emit XRPWrapped(msg.sender, xrpAmount, fxrpAmount, xrpTxHash);
        emit CollateralDeposited(msg.sender, collateralAmount, getCurrentCollateralRatio(msg.sender));
    }
    
    /**
     * @notice Unwrap FXRP back to XRP
     * @param fxrpAmount Amount of FXRP to unwrap
     * @param xrpDestination XRP address to receive unwrapped XRP
     */
    function unwrapFXRPToXRP(
        uint256 fxrpAmount,
        string memory xrpDestination
    ) external nonReentrant {
        require(fxrpAmount > 0, "Amount must be positive");
        require(fxrpToken.balanceOf(msg.sender) >= fxrpAmount, "Insufficient FXRP balance");
        require(bytes(xrpDestination).length > 0, "XRP destination required");
        
        // Check collateral ratio after unwrapping
        uint256 newFXRPBalance = userFXRPBalance[msg.sender] - fxrpAmount;
        uint256 requiredCollateral = (newFXRPBalance * MIN_COLLATERAL_RATIO) / 100;
        require(userCollateral[msg.sender] >= requiredCollateral, "Insufficient collateral");
        
        // Burn FXRP tokens
        fxrpToken.transferFrom(msg.sender, address(this), fxrpAmount);
        fxrpToken.burn(fxrpAmount);
        
        // Convert FXRP back to XRP amount
        uint256 xrpAmount = fxrpAmount / 1e12; // FXRP 18 decimals -> XRP 6 decimals
        
        // Update user balance
        userFXRPBalance[msg.sender] -= fxrpAmount;
        
        emit FXRPUnwrapped(msg.sender, fxrpAmount, xrpAmount, xrpDestination);
        
        // Note: Actual XRP transfer would be handled by off-chain relayer
        // This event triggers the XRP network transaction
    }
    
    /**
     * @notice Optimize FXRP yield by moving to best protocol
     * @param fxrpAmount Amount of FXRP to optimize
     * @param targetProtocol Target DeFi protocol
     * @param expectedYield Expected yield from the protocol
     */
    function optimizeFXRPYield(
        uint256 fxrpAmount,
        string memory targetProtocol,
        uint256 expectedYield
    ) external nonReentrant {
        require(fxrpAmount > 0, "Amount must be positive");
        require(fxrpToken.balanceOf(msg.sender) >= fxrpAmount, "Insufficient FXRP balance");
        require(bytes(targetProtocol).length > 0, "Target protocol required");
        
        // Transfer FXRP to this contract for management
        fxrpToken.transferFrom(msg.sender, address(this), fxrpAmount);
        
        // Here you would integrate with specific DeFi protocols
        // For demo, we'll just emit an event
        emit YieldOptimizationExecuted(msg.sender, fxrpAmount, targetProtocol, expectedYield);
        
        // In production, this would:
        // 1. Deposit FXRP into target protocol
        // 2. Track yield generation
        // 3. Allow user to claim rewards
    }
    
    /**
     * @notice Deposit additional collateral
     */
    function depositCollateral() external payable {
        require(msg.value > 0, "Must send collateral");
        
        userCollateral[msg.sender] += msg.value;
        
        emit CollateralDeposited(msg.sender, msg.value, getCurrentCollateralRatio(msg.sender));
    }
    
    /**
     * @notice Withdraw collateral (if ratio allows)
     * @param amount Amount to withdraw
     */
    function withdrawCollateral(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be positive");
        require(userCollateral[msg.sender] >= amount, "Insufficient collateral");
        
        // Check if withdrawal maintains minimum ratio
        uint256 newCollateral = userCollateral[msg.sender] - amount;
        uint256 requiredCollateral = (userFXRPBalance[msg.sender] * MIN_COLLATERAL_RATIO) / 100;
        require(newCollateral >= requiredCollateral, "Would violate collateral ratio");
        
        userCollateral[msg.sender] -= amount;
        
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Withdrawal failed");
    }
    
    /**
     * @notice Get current collateral ratio for user
     * @param user User address
     * @return Collateral ratio in percentage
     */
    function getCurrentCollateralRatio(address user) public view returns (uint256) {
        if (userFXRPBalance[user] == 0) return 0;
        return (userCollateral[user] * 100) / userFXRPBalance[user];
    }
    
    /**
     * @notice Get user's bridge status
     * @param user User address
     * @return collateral User's collateral amount
     * @return fxrpBalance User's FXRP balance
     * @return collateralRatio Current collateral ratio
     * @return canWithdraw Whether user can withdraw collateral
     */
    function getUserBridgeStatus(address user) external view returns (
        uint256 collateral,
        uint256 fxrpBalance,
        uint256 collateralRatio,
        bool canWithdraw
    ) {
        collateral = userCollateral[user];
        fxrpBalance = userFXRPBalance[user];
        collateralRatio = getCurrentCollateralRatio(user);
        
        uint256 requiredCollateral = (fxrpBalance * MIN_COLLATERAL_RATIO) / 100;
        canWithdraw = collateral > requiredCollateral;
        
        return (collateral, fxrpBalance, collateralRatio, canWithdraw);
    }
    
    /**
     * @notice Update bridge configuration (owner only)
     */
    function updateBridgeConfig(
        uint256 _minWrapAmount,
        uint256 _maxWrapAmount,
        uint256 _bridgeFee,
        bool _bridgeActive
    ) external onlyOwner {
        require(_bridgeFee <= 1000, "Fee too high (max 10%)");
        require(_minWrapAmount < _maxWrapAmount, "Invalid amount range");
        
        bridgeConfig = BridgeConfig({
            minWrapAmount: _minWrapAmount,
            maxWrapAmount: _maxWrapAmount,
            bridgeFee: _bridgeFee,
            bridgeActive: _bridgeActive
        });
    }
    
    /**
     * @notice Emergency pause bridge
     */
    function pauseBridge() external onlyOwner {
        bridgeConfig.bridgeActive = false;
    }
    
    /**
     * @notice Resume bridge operations
     */
    function resumeBridge() external onlyOwner {
        bridgeConfig.bridgeActive = true;
    }
}
