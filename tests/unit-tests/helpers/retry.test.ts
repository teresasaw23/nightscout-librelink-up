import "jest";
import {retry} from "../../../src/helpers/helpers";

describe("retry helper", () =>
{
    it("should return result on first success", async () =>
    {
        const fn = jest.fn().mockResolvedValue("success");

        const result = await retry(fn, {retryAttempts: 3, retryIntervalSeconds: 0});
        expect(result).toBe("success");
        expect(fn).toHaveBeenCalledTimes(1);
    });

    it("should retry on failure and succeed", async () =>
    {
        const fn = jest.fn()
            .mockRejectedValueOnce(new Error("fail 1"))
            .mockResolvedValue("success");

        const result = await retry(fn, {retryAttempts: 2, retryIntervalSeconds: 0});
        expect(result).toBe("success");
        expect(fn).toHaveBeenCalledTimes(2);
    });

    it("should throw after exhausting all retry attempts", async () =>
    {
        const fn = jest.fn().mockRejectedValue(new Error("persistent failure"));

        await expect(
            retry(fn, {retryAttempts: 2, retryIntervalSeconds: 0})
        ).rejects.toThrow("persistent failure");
        expect(fn).toHaveBeenCalledTimes(3);
    });

    it("should throw immediately when retryAttempts is 0", async () =>
    {
        const fn = jest.fn().mockRejectedValue(new Error("immediate failure"));

        await expect(
            retry(fn, {retryAttempts: 0, retryIntervalSeconds: 0})
        ).rejects.toThrow("immediate failure");
        expect(fn).toHaveBeenCalledTimes(1);
    });

    it("should retry the correct number of times", async () =>
    {
        const fn = jest.fn()
            .mockRejectedValueOnce(new Error("fail 1"))
            .mockRejectedValueOnce(new Error("fail 2"))
            .mockRejectedValueOnce(new Error("fail 3"))
            .mockResolvedValue("success");

        const result = await retry(fn, {retryAttempts: 3, retryIntervalSeconds: 0});
        expect(result).toBe("success");
        expect(fn).toHaveBeenCalledTimes(4);
    });

    it("should work with synchronous functions", async () =>
    {
        const fn = jest.fn().mockReturnValue("sync-result");

        const result = await retry(fn, {retryAttempts: 1, retryIntervalSeconds: 0});
        expect(result).toBe("sync-result");
        expect(fn).toHaveBeenCalledTimes(1);
    });
});
