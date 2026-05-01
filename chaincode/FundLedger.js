'use strict';

const { Contract } = require('fabric-contract-api');

class FundLedger extends Contract {

    async initLedger(ctx) {
        console.info('============= START : Initialize Ledger ===========');
        console.info('============= END : Initialize Ledger ===========');
    }

    async createTransaction(ctx, txString) {
        const tx = JSON.parse(txString);
        
        // RBAC Check via Client Identity
        const clientRole = ctx.clientIdentity.getAttributeValue('role');
        if (clientRole !== 'admin' && clientRole !== 'agency_system') {
            throw new Error('Unauthorized: Only admin or agency systems can create transactions.');
        }

        const exists = await this.transactionExists(ctx, tx.tx_id);
        if (exists) {
            throw new Error(`The transaction ${tx.tx_id} already exists`);
        }

        tx.docType = 'transaction';
        tx.status = 'CREATED';
        tx.timestamp = new Date().toISOString();

        await ctx.stub.putState(tx.tx_id, Buffer.from(JSON.stringify(tx)));
        
        // Emit event for ML pipeline to ingest
        ctx.stub.setEvent('TxCreatedEvent', Buffer.from(tx.tx_id));
        
        return JSON.stringify(tx);
    }

    async readTransaction(ctx, txId) {
        const txJSON = await ctx.stub.getState(txId);
        if (!txJSON || txJSON.length === 0) {
            throw new Error(`The transaction ${txId} does not exist`);
        }
        return txJSON.toString();
    }

    async transactionExists(ctx, txId) {
        const txJSON = await ctx.stub.getState(txId);
        return txJSON && txJSON.length > 0;
    }
}

module.exports = FundLedger;
