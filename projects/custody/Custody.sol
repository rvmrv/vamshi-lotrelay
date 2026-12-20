// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.39;

/// Two-party handovers for each batch on a fixed three-stop route.
contract Custody {
    struct Batch { uint8 stage; bool pending; uint64 offerId; }
    mapping(bytes32 => Batch) public batches;
    address[3] public route;
    enum Action { Created, Offered, Cancelled, Accepted }
    event Changed(bytes32 indexed batch, uint8 stage, Action action, address actor, uint64 offerId);
    error BadRoute();
    error WrongActor();
    error WrongStage();
    error StaleOffer();
    constructor(address carrier, address shop) {
        if (carrier == address(0) || shop == address(0) || carrier == shop ||
            carrier == msg.sender || shop == msg.sender) revert BadRoute();
        route = [msg.sender, carrier, shop];
    }
    function register(bytes32 batch) external {
        if (msg.sender != route[0]) revert WrongActor();
        if (batch == bytes32(0) || batches[batch].stage != 0) revert WrongStage();
        batches[batch].stage = 1;
        emit Changed(batch, 1, Action.Created, msg.sender, 0);
    }
    function offer(bytes32 batch) external {
        Batch storage b = batches[batch];
        if (b.stage == 0 || b.stage >= 3 || b.pending) revert WrongStage();
        if (msg.sender != route[b.stage - 1]) revert WrongActor();
        b.pending = true;
        ++b.offerId;
        emit Changed(batch, b.stage, Action.Offered, msg.sender, b.offerId);
    }
    function respond(bytes32 batch, uint64 expected, bool accept) external {
        Batch storage b = batches[batch];
        if (!b.pending || b.offerId != expected) revert StaleOffer();
        if (msg.sender != route[accept ? b.stage : b.stage - 1]) revert WrongActor();
        b.pending = false;
        if (accept) ++b.stage;
        emit Changed(batch, b.stage, accept ? Action.Accepted : Action.Cancelled, msg.sender, expected);
    }
}
