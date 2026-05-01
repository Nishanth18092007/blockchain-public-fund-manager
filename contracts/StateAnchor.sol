// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title StateAnchor
 * @dev Public Ethereum contract to store Merkle roots of the permissioned ledger,
 * ensuring tamper-evidence and immutability for the public.
 */
contract StateAnchor {
    event BlockAnchored(bytes32 indexed merkleRoot, uint256 timestamp);
    address public admin;

    constructor() {
        admin = msg.sender;
    }

    /**
     * @dev Anchors a new Merkle root from the primary ledger.
     * @param _root The 32-byte Merkle root hash.
     */
    function anchor(bytes32 _root) external {
        require(msg.sender == admin, "Only admin can anchor state");
        emit BlockAnchored(_root, block.timestamp);
    }
}
