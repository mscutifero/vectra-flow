// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

/// @title TradeEscrow
/// @notice Manages individual trade escrows for LatAm→China cross-border payments.
///         An AI oracle (backend server wallet) verifies shipment documents and
///         releases funds to the exporter. Compliance passport hashes are anchored
///         on-chain for auditing. The vault sends USDC directly to this contract;
///         the owner then calls registerFunding to activate the escrow.
contract TradeEscrow {
    // -------------------------------------------------------------------------
    // Types
    // -------------------------------------------------------------------------

    enum State { None, Funded, Released, Refunded }

    struct Escrow {
        address importer;     // refund recipient
        address exporter;     // release recipient
        address funder;       // who funded (vault address or importer for direct)
        uint256 amount;       // USDC amount (6 decimals)
        uint64  deadline;     // unix timestamp; after this, refund is allowed
        State   state;
        bytes32 passportHash; // compliance passport hash anchored on-chain
        bytes32 docHash;      // shipping doc hash (set at release by oracle)
    }

    // -------------------------------------------------------------------------
    // State
    // -------------------------------------------------------------------------

    mapping(bytes32 => Escrow) public escrows;
    address public oracle; // backend oracle wallet — can call release
    address public owner;
    address public immutable token; // MockUSDC

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event EscrowCreated(
        bytes32 indexed escrowId,
        address importer,
        address exporter,
        uint256 amount,
        bytes32 passportHash
    );
    event EscrowFunded(bytes32 indexed escrowId, address funder, uint256 amount);
    event EscrowReleased(bytes32 indexed escrowId, address exporter, uint256 amount, bytes32 docHash);
    event EscrowRefunded(bytes32 indexed escrowId, address importer, uint256 amount);

    // -------------------------------------------------------------------------
    // Modifiers
    // -------------------------------------------------------------------------

    modifier onlyOwner() {
        require(msg.sender == owner, "TradeEscrow: not owner");
        _;
    }

    modifier onlyOracle() {
        require(msg.sender == oracle, "TradeEscrow: not oracle");
        _;
    }

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    constructor(address _token, address _oracle) {
        require(_token != address(0), "TradeEscrow: zero token address");
        require(_oracle != address(0), "TradeEscrow: zero oracle address");
        owner = msg.sender;
        token = _token;
        oracle = _oracle;
    }

    // -------------------------------------------------------------------------
    // Admin functions
    // -------------------------------------------------------------------------

    /// @notice Update the oracle address.
    function setOracle(address _oracle) external onlyOwner {
        require(_oracle != address(0), "TradeEscrow: zero oracle address");
        oracle = _oracle;
    }

    /// @notice Register a new escrow record. Must be called before funding.
    /// @param escrowId      Unique identifier for this trade.
    /// @param importer      Party that will receive a refund if the trade fails.
    /// @param exporter      Party that receives payment on successful delivery.
    /// @param amount        Expected USDC amount (6 decimals).
    /// @param deadline      Unix timestamp after which the importer may claim a refund.
    /// @param passportHash  Keccak256 hash of the compliance passport document.
    function createEscrow(
        bytes32 escrowId,
        address importer,
        address exporter,
        uint256 amount,
        uint64  deadline,
        bytes32 passportHash
    ) external onlyOwner {
        require(escrows[escrowId].state == State.None, "TradeEscrow: escrow already exists");
        require(importer != address(0), "TradeEscrow: zero importer");
        require(exporter != address(0), "TradeEscrow: zero exporter");
        require(amount > 0, "TradeEscrow: zero amount");
        require(deadline > block.timestamp, "TradeEscrow: deadline in the past");

        escrows[escrowId] = Escrow({
            importer:     importer,
            exporter:     exporter,
            funder:       address(0),
            amount:       amount,
            deadline:     deadline,
            state:        State.None,
            passportHash: passportHash,
            docHash:      bytes32(0)
        });

        emit EscrowCreated(escrowId, importer, exporter, amount, passportHash);
    }

    /// @notice Confirm that the vault has sent the required USDC to this contract.
    ///         Called by the owner (backend) after MarketVault.fundEscrow completes.
    ///         The contract verifies it holds at least escrow.amount tokens before
    ///         transitioning the escrow to Funded state.
    /// @param escrowId  The escrow to activate.
    /// @param funder    Address of the vault (or party) that sent the tokens.
    function registerFunding(bytes32 escrowId, address funder) external onlyOwner {
        Escrow storage e = escrows[escrowId];
        require(e.state == State.None, "TradeEscrow: escrow not in None state");
        require(e.amount > 0, "TradeEscrow: escrow not created");

        uint256 contractBalance = IERC20(token).balanceOf(address(this));
        require(contractBalance >= e.amount, "TradeEscrow: insufficient token balance");

        e.funder = funder;
        e.state  = State.Funded;

        emit EscrowFunded(escrowId, funder, e.amount);
    }

    // -------------------------------------------------------------------------
    // Oracle functions
    // -------------------------------------------------------------------------

    /// @notice Release funds to the exporter after shipment docs are verified.
    /// @param escrowId  The escrow to release.
    /// @param docHash   Keccak256 hash of the verified shipping document.
    function release(bytes32 escrowId, bytes32 docHash) external onlyOracle {
        Escrow storage e = escrows[escrowId];
        require(e.state == State.Funded, "TradeEscrow: escrow not funded");

        e.state   = State.Released;
        e.docHash = docHash;

        bool ok = IERC20(token).transfer(e.exporter, e.amount);
        require(ok, "TradeEscrow: transfer to exporter failed");

        emit EscrowReleased(escrowId, e.exporter, e.amount, docHash);
    }

    // -------------------------------------------------------------------------
    // Permissionless functions
    // -------------------------------------------------------------------------

    /// @notice Refund the importer if the deadline has passed without a release.
    /// @param escrowId  The escrow to refund.
    function refund(bytes32 escrowId) external {
        Escrow storage e = escrows[escrowId];
        require(e.state == State.Funded, "TradeEscrow: escrow not funded");
        require(block.timestamp > e.deadline, "TradeEscrow: deadline not reached");

        e.state = State.Refunded;

        bool ok = IERC20(token).transfer(e.importer, e.amount);
        require(ok, "TradeEscrow: transfer to importer failed");

        emit EscrowRefunded(escrowId, e.importer, e.amount);
    }

    // -------------------------------------------------------------------------
    // View functions
    // -------------------------------------------------------------------------

    /// @notice Returns the full escrow struct for off-chain inspection or regulator queries.
    function getEscrow(bytes32 escrowId) external view returns (Escrow memory) {
        return escrows[escrowId];
    }
}
