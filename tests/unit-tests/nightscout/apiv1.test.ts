import "jest";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import {Client} from "../../../src/nightscout/apiv1";
import {NightscoutConfig, Entry, Direction} from "../../../src/nightscout/interface";

const mock = new MockAdapter(axios);

const testConfig: NightscoutConfig = {
    nightscoutApiToken: "test-api-secret-hash",
    nightscoutBaseUrl: "http://localhost:1337/",
    nightscoutDevice: "nightscout-librelink-up",
    nightscoutApp: "librelinkup-to-nightscout-script",
};

describe("Nightscout API v1 Client", () =>
{
    let client: Client;

    beforeEach(() =>
    {
        client = new Client(testConfig);
        mock.reset();
    });

    describe("constructor", () =>
    {
        it("should initialize with config values", () =>
        {
            expect(client.baseUrl).toBe(testConfig.nightscoutBaseUrl);
            expect(client.device).toBe(testConfig.nightscoutDevice);
            expect(client.headers["api-secret"]).toBe(testConfig.nightscoutApiToken);
            expect(client.headers["Content-Type"]).toBe("application/json");
        });
    });

    describe("lastEntry", () =>
    {
        it("should return the last entry on success", async () =>
        {
            mock.onGet("http://localhost:1337/api/v1/entries?count=1")
                .reply(200, [
                    {
                        date: 1672531200000,
                        sgv: 120,
                        direction: "Flat",
                    },
                ]);

            const entry = await client.lastEntry();
            expect(entry).not.toBeNull();
            expect(entry?.sgv).toBe(120);
        });

        it("should return null when no entries exist", async () =>
        {
            mock.onGet("http://localhost:1337/api/v1/entries?count=1")
                .reply(200, []);

            const entry = await client.lastEntry();
            expect(entry).toBeNull();
        });

        it("should return null when response data is falsy", async () =>
        {
            mock.onGet("http://localhost:1337/api/v1/entries?count=1")
                .reply(200, null);

            const entry = await client.lastEntry();
            expect(entry).toBeNull();
        });

        it("should throw on non-200 status", async () =>
        {
            mock.onGet("http://localhost:1337/api/v1/entries?count=1")
                .reply(500);

            await expect(client.lastEntry()).rejects.toThrow();
        });
    });

    describe("uploadEntries", () =>
    {
        const testEntries: Entry[] = [
            {
                date: new Date("2023-01-01T00:00:00Z"),
                sgv: 120,
                direction: Direction.Flat,
            },
            {
                date: new Date("2023-01-01T00:05:00Z"),
                sgv: 125,
            },
        ];

        it("should upload entries in v1 format", async () =>
        {
            mock.onPost("http://localhost:1337/api/v1/entries")
                .reply(200);

            await expect(client.uploadEntries(testEntries)).resolves.toBeUndefined();

            const postRequest = mock.history.post[0];
            const payload = JSON.parse(postRequest.data);
            expect(payload).toHaveLength(2);

            expect(payload[0].type).toBe("sgv");
            expect(payload[0].sgv).toBe(120);
            expect(payload[0].direction).toBe("Flat");
            expect(payload[0].device).toBe("nightscout-librelink-up");
            expect(payload[0].date).toBe(new Date("2023-01-01T00:00:00Z").getTime());
            expect(payload[0].dateString).toBe(new Date("2023-01-01T00:00:00Z").toISOString());

            expect(payload[1].sgv).toBe(125);
            expect(payload[1].direction).toBeUndefined();
        });

        it("should throw on non-200 status", async () =>
        {
            mock.onPost("http://localhost:1337/api/v1/entries")
                .reply(500);

            await expect(client.uploadEntries(testEntries)).rejects.toThrow();
        });
    });
});
