    export type SimpleString = {
        type: "simple_string";
        value: string;
    };

    export type BulkString = {
        type: "bulk_string";
        value: Buffer | null
    };

    export type RESPError = {
        type: "error";
        value: string;
    };

    export type RESPInteger = {
        type: "integer";
        value: bigint;
    };

    export type RESPArray = {
        type:"array";
        value: RESPValue[]|null;
    }

    export type RESPString = SimpleString | BulkString;

   export class RESPProtocolError extends Error {
    readonly code: string;

    constructor(message: string, code = "PROTOCOL_ERROR") {
        super(message);
        this.name = "RESPProtocolError";
        this.code = code;
    }
}

    export type RESPValue =
        | RESPString
        | RESPError
        | RESPInteger
        | RESPArray;