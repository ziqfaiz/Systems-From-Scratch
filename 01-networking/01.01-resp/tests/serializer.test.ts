import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { serialize } from "../src/serializer.ts";
import { RESPProtocolError } from "../src/types.ts";

describe("RESP2 serializer", () => {
    describe("simple_string", () => {
        it("serializes a simple string", () => {
            const buf = serialize({ type: "simple_string", value: "OK" });
            assert.deepEqual(buf, Buffer.from("+OK\r\n"));
        });

        it("serializes an empty simple string", () => {
            const buf = serialize({ type: "simple_string", value: "" });
            assert.deepEqual(buf, Buffer.from("+\r\n"));
        });

        it("throws RESPProtocolError if simple string contains CR or LF", () => {
            assert.throws(
                () => serialize({ type: "simple_string", value: "bad\r\nline" }),
                RESPProtocolError
            );
            assert.throws(
                () => serialize({ type: "simple_string", value: "bad\nline" }),
                RESPProtocolError
            );
        });
    });

    describe("error", () => {
        it("serializes an error message", () => {
            const buf = serialize({ type: "error", value: "ERR unknown command" });
            assert.deepEqual(buf, Buffer.from("-ERR unknown command\r\n"));
        });

        it("throws RESPProtocolError if error contains CR or LF", () => {
            assert.throws(
                () => serialize({ type: "error", value: "ERR\rbad" }),
                RESPProtocolError
            );
        });
    });

    describe("integer", () => {
        it("serializes zero, positive, and negative integers", () => {
            assert.deepEqual(serialize({ type: "integer", value: 0n }), Buffer.from(":0\r\n"));
            assert.deepEqual(serialize({ type: "integer", value: 1000n }), Buffer.from(":1000\r\n"));
            assert.deepEqual(serialize({ type: "integer", value: -42n }), Buffer.from(":-42\r\n"));
        });

        it("serializes signed 64-bit boundary values", () => {
            const min = -(2n ** 63n);
            const max = 2n ** 63n - 1n;

            assert.deepEqual(
                serialize({ type: "integer", value: min }),
                Buffer.from(`:${min}\r\n`)
            );
            assert.deepEqual(
                serialize({ type: "integer", value: max }),
                Buffer.from(`:${max}\r\n`)
            );
        });

        it("throws RESPProtocolError when integer is outside signed 64-bit range", () => {
            const tooSmall = -(2n ** 63n) - 1n;
            const tooLarge = 2n ** 63n;

            assert.throws(
                () => serialize({ type: "integer", value: tooSmall }),
                RESPProtocolError
            );
            assert.throws(
                () => serialize({ type: "integer", value: tooLarge }),
                RESPProtocolError
            );
        });
    });

    describe("bulk_string", () => {
        it("serializes a normal bulk string", () => {
            const buf = serialize({ type: "bulk_string", value: Buffer.from("hello") });
            assert.deepEqual(buf, Buffer.from("$5\r\nhello\r\n"));
        });

        it("serializes an empty bulk string", () => {
            const buf = serialize({ type: "bulk_string", value: Buffer.alloc(0) });
            assert.deepEqual(buf, Buffer.from("$0\r\n\r\n"));
        });

        it("serializes a null bulk string", () => {
            const buf = serialize({ type: "bulk_string", value: null });
            assert.deepEqual(buf, Buffer.from("$-1\r\n"));
        });

        it("uses byte length for multi-byte UTF-8 and preserves binary bytes", () => {
            const emoji = Buffer.from("🚀", "utf8"); // 4 bytes in UTF-8, 2 chars in UTF-16
            assert.deepEqual(
                serialize({ type: "bulk_string", value: emoji }),
                Buffer.concat([Buffer.from("$4\r\n"), emoji, Buffer.from("\r\n")])
            );

            const binary = Buffer.from([0x00, 0x0d, 0x0a, 0xff]);
            assert.deepEqual(
                serialize({ type: "bulk_string", value: binary }),
                Buffer.concat([Buffer.from("$4\r\n"), binary, Buffer.from("\r\n")])
            );
        });
    });

    describe("array", () => {
        it("serializes an empty array", () => {
            const buf = serialize({ type: "array", value: [] });
            assert.deepEqual(buf, Buffer.from("*0\r\n"));
        });

        it("serializes a null array", () => {
            const buf = serialize({ type: "array", value: null });
            assert.deepEqual(buf, Buffer.from("*-1\r\n"));
        });

        it("serializes a command array of bulk strings", () => {
            const buf = serialize({
                type: "array",
                value: [
                    { type: "bulk_string", value: Buffer.from("GET") },
                    { type: "bulk_string", value: Buffer.from("foo") },
                ],
            });
            assert.deepEqual(buf, Buffer.from("*2\r\n$3\r\nGET\r\n$3\r\nfoo\r\n"));
        });

        it("serializes nested and mixed-type arrays", () => {
            const buf = serialize({
                type: "array",
                value: [
                    {
                        type: "array",
                        value: [
                            { type: "integer", value: 1n },
                            { type: "simple_string", value: "OK" },
                        ],
                    },
                    { type: "bulk_string", value: null },
                ],
            });
            assert.deepEqual(buf, Buffer.from("*2\r\n*2\r\n:1\r\n+OK\r\n$-1\r\n"));
        });
    });
});
