import { buffer } from "stream/consumers";
import type { BulkString, RESPArray, RESPError, RESPInteger, RESPValue, SimpleString } from "./types.ts";
import { RESPProtocolError } from "./types.ts";

const CRLF ="\r\n";

const INT64_MIN = -(2n ** 63n);
const INT64_MAX = (2n ** 63n) - 1n;

// The serialize() function acts as a dispatcher. 
// It determines which serializer to call based on the discriminant (data.type).
export function serialize(data: RESPValue): Buffer {
    switch (data.type) {
        case "simple_string":
            return serializeSimpleString(data);

        case "bulk_string":
            return serializeBulkString(data);

        case "error":
            return serializeError(data);

        case "integer":
            return serializeInteger(data);

        case "array":
            return serializeArray(data);
    }
}

//Simple String
//+<data>\r\n
function serializeSimpleString(data: SimpleString): Buffer{
    //throw error because payload should not have /r or /n
    if (/[\r\n]/.test(data.value)){
        throw new RESPProtocolError("Invalid simple string");
    }
    return Buffer.from(`+${data.value}${CRLF}`)
}

//Bulk String
//$<length>\r\n<data>\r\n
function serializeBulkString(data: BulkString): Buffer{
     if (data.value === null) {
        return Buffer.from(`$-1${CRLF}`);
    }
    return Buffer.concat([
        Buffer.from(`$${data.value.length}${CRLF}`),
        data.value,
        Buffer.from(`${CRLF}`)
    ]);
}

//Error
//-<message>\r\n
function serializeError(data: RESPError): Buffer {
    if (/[\r\n]/.test(data.value)) {
        throw new RESPProtocolError("Invalid RESP error");
    }
    return Buffer.from(`-${data.value}${CRLF}`);
}

//Integer
//:[<+|->]<value>\r\n
function serializeInteger(data: RESPInteger): Buffer{
    if(data.value<INT64_MIN||data.value>INT64_MAX){
        throw new RESPProtocolError("Integer out of range");
    }
    return Buffer.from(`:${data.value}${CRLF}`);
}

//Array
//*<number-of-elements>\r\n<element-1>...<element-n> 
function serializeArray(data: RESPArray):Buffer{
    if (data.value === null){
        return Buffer.from(`*-1${CRLF}`);
    }
    const header = Buffer.from(`*${data.value.length}${CRLF}`);
    const elements = data.value.map(element => serialize(element));

    return Buffer.concat([header, ...elements]);
}
