import "jest";
import readConfig from "../../../src/config";

describe("Config", () =>
{
    const env = process.env;

    beforeEach(() =>
    {
        jest.resetModules();
        process.env = {
            ...env,
            NIGHTSCOUT_API_TOKEN: "test-token",
            NIGHTSCOUT_URL: "localhost:1337",
            NIGHTSCOUT_DISABLE_HTTPS: "true",
            LINK_UP_USERNAME: "test@test.com",
            LINK_UP_PASSWORD: "testpassword",
        };
    });

    afterEach(() =>
    {
        process.env = env;
    });

    it("should return default config values", () =>
    {
        const config = readConfig();
        expect(config.nightscoutApiToken).toBe("test-token");
        expect(config.nightscoutBaseUrl).toContain("localhost");
        expect(config.linkUpUsername).toBe("test@test.com");
        expect(config.linkUpPassword).toBe("testpassword");
        expect(config.linkUpVersion).toBe("4.16.0");
        expect(config.logLevel).toBe("info");
        expect(config.singleShot).toBe(true);
        expect(config.allData).toBe(false);
        expect(config.nightscoutApiV3).toBe(false);
        expect(config.linkUpRegion).toBe("EU");
        expect(config.linkUpTimeInterval).toBe(5);
        expect(config.retryAttempts).toBe(0);
        expect(config.retryIntervalSeconds).toBe(30);
    });

    it("should use https protocol when NIGHTSCOUT_DISABLE_HTTPS is not set", () =>
    {
        delete process.env.NIGHTSCOUT_DISABLE_HTTPS;
        process.env.NIGHTSCOUT_URL = "nightscout.example.com";
        const config = readConfig();
        expect(config.nightscoutBaseUrl).toContain("https://");
        expect(config.nightscoutDisableHttps).toBe(false);
    });

    it("should use http protocol when NIGHTSCOUT_DISABLE_HTTPS is true", () =>
    {
        const config = readConfig();
        expect(config.nightscoutBaseUrl).toContain("http://");
        expect(config.nightscoutDisableHttps).toBe(true);
    });

    it("should set SINGLE_SHOT correctly", () =>
    {
        process.env.SINGLE_SHOT = "true";
        const config = readConfig();
        expect(config.singleShot).toBe(true);
    });

    it("should set ALL_DATA correctly", () =>
    {
        process.env.ALL_DATA = "true";
        const config = readConfig();
        expect(config.allData).toBe(true);
    });

    it("should set NIGHTSCOUT_API_V3 and default device name", () =>
    {
        process.env.NIGHTSCOUT_API_V3 = "true";
        const config = readConfig();
        expect(config.nightscoutApiV3).toBe(true);
        expect(config.nightscoutDevice).toBe("freestyle-libre");
    });

    it("should use default device name for v1 API", () =>
    {
        process.env.NIGHTSCOUT_API_V3 = "false";
        const config = readConfig();
        expect(config.nightscoutDevice).toBe("nightscout-librelink-up");
    });

    it("should use custom device name when set", () =>
    {
        process.env.NIGHTSCOUT_DEVICE_NAME = "my-custom-device";
        const config = readConfig();
        expect(config.nightscoutDevice).toBe("my-custom-device");
    });

    it("should parse LINK_UP_TIME_INTERVAL", () =>
    {
        process.env.LINK_UP_TIME_INTERVAL = "15";
        const config = readConfig();
        expect(config.linkUpTimeInterval).toBe(15);
    });

    it("should log error for invalid LOG_LEVEL", () =>
    {
        const consoleSpy = jest.spyOn(console, "log").mockImplementation();
        process.env.LOG_LEVEL = "verbose";
        readConfig();
        expect(consoleSpy).toHaveBeenCalledWith(
            expect.stringContaining("LOG_LEVEL should be either")
        );
        consoleSpy.mockRestore();
    });

    it("should accept 'info' LOG_LEVEL", () =>
    {
        process.env.LOG_LEVEL = "info";
        const config = readConfig();
        expect(config.logLevel).toBe("info");
    });

    it("should accept 'debug' LOG_LEVEL", () =>
    {
        process.env.LOG_LEVEL = "debug";
        const config = readConfig();
        expect(config.logLevel).toBe("debug");
    });

    it("should log error for invalid LINK_UP_REGION", () =>
    {
        const consoleSpy = jest.spyOn(console, "log").mockImplementation();
        process.env.LINK_UP_REGION = "INVALID";
        readConfig();
        expect(consoleSpy).toHaveBeenCalledWith(
            expect.stringContaining("LINK_UP_REGION should be one of")
        );
        consoleSpy.mockRestore();
    });

    it("should accept valid LINK_UP_REGION", () =>
    {
        process.env.LINK_UP_REGION = "US";
        const config = readConfig();
        expect(config.linkUpRegion).toBe("US");
    });

    it("should log error for non-numeric LINK_UP_TIME_INTERVAL", () =>
    {
        const consoleSpy = jest.spyOn(console, "log").mockImplementation();
        process.env.LINK_UP_TIME_INTERVAL = "notanumber";
        readConfig();
        expect(consoleSpy).toHaveBeenCalledWith(
            expect.stringContaining("LINK_UP_TIME_INTERVAL expected to be an integer")
        );
        consoleSpy.mockRestore();
    });

    it("should parse retry config", () =>
    {
        process.env.RETRY_ATTEMPTS = "3";
        process.env.RETRY_INTERVAL_SECONDS = "60";
        const config = readConfig();
        expect(config.retryAttempts).toBe(3);
        expect(config.retryIntervalSeconds).toBe(60);
    });

    it("should set nightscoutApp from APP env var", () =>
    {
        process.env.APP = "my-custom-app";
        const config = readConfig();
        expect(config.nightscoutApp).toBe("my-custom-app");
    });

    it("should set linkUpConnection from LINK_UP_CONNECTION", () =>
    {
        process.env.LINK_UP_CONNECTION = "patient-123";
        const config = readConfig();
        expect(config.linkUpConnection).toBe("patient-123");
    });
});
