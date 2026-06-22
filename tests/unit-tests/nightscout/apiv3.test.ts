import "jest";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import {Client} from "../../../src/nightscout/apiv3";
import {NightscoutConfig, Entry, Direction} from "../../../src/nightscout/interface";

const mock = new MockAdapter(axios);

const testConfig: NightscoutConfig = {
    nightscoutApiToken: "test-api-token",
    nightscoutBaseUrl: "http://localhost:1337/",
    nightscoutDevice: "freestyle-libre",
    nightscoutApp: "librelinkup-to-nightscout-script",
};

describe("Nightscout API v3 Client", () =>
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
            expect(client.accessToken).toBe(testConfig.nightscoutApiToken);
            expect(client.app).toBe(testConfig.nightscoutApp);
            expect(client.headers["Content-Type"]).toBe("application/json");
            expect(client.headers["Authorization"]).toBe("");
        });
    });

    describe("getJwtToken", () =>
    {
        it("should return a JWT token on success", async () =>
        {
            mock.onGet("http://localhost:1337/api/v2/authorization/request/test-api-token")
                .reply(200, {token: "jwt-token-123"});

            const token = await client.getJwtToken();
            expect(token).toBe("jwt-token-123");
        });

        it("should return empty string on non-200 status", async () =>
        {
            mock.onGet("http://localhost:1337/api/v2/authorization/request/test-api-token")
                .reply(200, {token: ""});

            const token = await client.getJwtToken();
            expect(token).toBe("");
        });

        it("should return empty string on network error", async () =>
        {
            mock.onGet("http://localhost:1337/api/v2/authorization/request/test-api-token")
                .networkError();

            const token = await client.getJwtToken();
            expect(token).toBe("");
        });

        it("should throw on non-200 status code", async () =>
        {
            mock.onGet("http://localhost:1337/api/v2/authorization/request/test-api-token")
                .reply(401, {});

            const token = await client.getJwtToken();
            expect(token).toBe("");
        });
    });

    describe("lastEntry", () =>
    {
        it("should return the last entry on success", async () =>
        {
            mock.onGet("http://localhost:1337/api/v2/authorization/request/test-api-token")
                .reply(200, {token: "jwt-token-123"});
            mock.onGet("http://localhost:1337/api/v3/entries?limit=1&sort$desc=date")
                .reply(200, {
                    result: [
                        {
                            date: new Date("2023-01-01T00:00:00Z"),
                            sgv: 120,
                            direction: "Flat",
                        },
                    ],
                });

            const entry = await client.lastEntry();
            expect(entry).not.toBeNull();
            expect(entry?.sgv).toBe(120);
            expect(entry?.direction).toBe("Flat");
        });

        it("should throw on non-200 status", async () =>
        {
            mock.onGet("http://localhost:1337/api/v2/authorization/request/test-api-token")
                .reply(200, {token: "jwt-token-123"});
            mock.onGet("http://localhost:1337/api/v3/entries?limit=1&sort$desc=date")
                .reply(500);

            await expect(client.lastEntry()).rejects.toThrow("Failed to get last entry");
        });

        it("should throw when result array is empty", async () =>
        {
            mock.onGet("http://localhost:1337/api/v2/authorization/request/test-api-token")
                .reply(200, {token: "jwt-token-123"});
            mock.onGet("http://localhost:1337/api/v3/entries?limit=1&sort$desc=date")
                .reply(200, {result: []});

            await expect(client.lastEntry()).rejects.toThrow("Last entry not found in response data");
        });

        it("should throw when result is missing from response", async () =>
        {
            mock.onGet("http://localhost:1337/api/v2/authorization/request/test-api-token")
                .reply(200, {token: "jwt-token-123"});
            mock.onGet("http://localhost:1337/api/v3/entries?limit=1&sort$desc=date")
                .reply(200, {});

            await expect(client.lastEntry()).rejects.toThrow("Last entry not found in response data");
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

        it("should upload entries one-by-one (APIv3 accepts single entries)", async () =>
        {
            mock.onGet("http://localhost:1337/api/v2/authorization/request/test-api-token")
                .reply(200, {token: "jwt-token-123"});
            mock.onPost("http://localhost:1337/api/v3/entries")
                .reply(201);

            await expect(client.uploadEntries(testEntries)).resolves.toBeUndefined();

            const postRequests = mock.history.post.filter(
                (r) => r.url === "http://localhost:1337/api/v3/entries"
            );
            expect(postRequests.length).toBe(2);

            const firstPayload = JSON.parse(postRequests[0].data);
            expect(firstPayload.type).toBe("sgv");
            expect(firstPayload.sgv).toBe(120);
            expect(firstPayload.direction).toBe("Flat");
            expect(firstPayload.device).toBe("freestyle-libre");
            expect(firstPayload.app).toBe("librelinkup-to-nightscout-script");

            const secondPayload = JSON.parse(postRequests[1].data);
            expect(secondPayload.sgv).toBe(125);
            expect(secondPayload.direction).toBeUndefined();
        });

        it("should throw when entries array is empty", async () =>
        {
            await expect(client.uploadEntries([])).rejects.toThrow("No entries to upload");
        });

        it("should throw when a POST returns non-201 status", async () =>
        {
            mock.onGet("http://localhost:1337/api/v2/authorization/request/test-api-token")
                .reply(200, {token: "jwt-token-123"});
            mock.onPost("http://localhost:1337/api/v3/entries")
                .reply(500);

            await expect(client.uploadEntries(testEntries)).rejects.toThrow("failed to post new entries");
        });
    });
});
