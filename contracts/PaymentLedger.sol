// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title PaymentLedger
/// @notice Sends ETH and saves the record in one transaction.
/// Either both happen or neither does, so every record is a real payment.
/// The contract passes the ETH on at once and never keeps any.
contract PaymentLedger {
    struct Payment {
        address sender;
        address receiver;
        uint256 amount;
        string message;
        uint256 timestamp;
        string keyword;
    }

    uint256 public constant MAX_MESSAGE_BYTES = 480;
    uint256 public constant MAX_KEYWORD_BYTES = 120;

    Payment[] private payments;

    event PaymentSent(
        address indexed sender,
        address indexed receiver,
        uint256 amount,
        string message,
        uint256 timestamp,
        string keyword
    );

    error NoAmount();
    error BadReceiver();
    error TextTooLong();
    error PaymentFailed();

    /// @notice Sends all the attached ETH to `receiver` and saves the record.
    function sendAndRecord(address payable receiver, string calldata message, string calldata keyword) external payable {
        if (msg.value == 0) revert NoAmount();
        if (receiver == address(0) || receiver == address(this)) revert BadReceiver();
        if (bytes(message).length > MAX_MESSAGE_BYTES || bytes(keyword).length > MAX_KEYWORD_BYTES) {
            revert TextTooLong();
        }

        // Save first and send last, so a receiver that calls back cannot disturb the record.
        payments.push(Payment(msg.sender, receiver, msg.value, message, block.timestamp, keyword));
        emit PaymentSent(msg.sender, receiver, msg.value, message, block.timestamp, keyword);

        (bool sent, ) = receiver.call{value: msg.value}("");
        if (!sent) revert PaymentFailed();
    }

    function getAllTransactions() external view returns (Payment[] memory) {
        return payments;
    }

    function getTransactionCount() external view returns (uint256) {
        return payments.length;
    }
}
