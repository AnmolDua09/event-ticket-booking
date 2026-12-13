import { describe, it, expect, vi, afterEach } from "vitest";
import { ApiError, api, setAuthToken, setUnauthorizedHandler, toQueryString } from "./client";

const mockFetch = (status: number, body?: unknown) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

describe("api client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setAuthToken(null);
    setUnauthorizedHandler(null);
  });

  it("builds query strings from non-empty values only", () => {
    expect(toQueryString({ q: "rock", category: "", includePast: false, minPrice: undefined })).toBe("?q=rock");
    expect(toQueryString({ includePast: true })).toBe("?includePast=true");
    expect(toQueryString({})).toBe("");
  });

  it("sends the bearer token and JSON body", async () => {
    const fetchSpy = mockFetch(201, { id: 1 });
    setAuthToken("abc");

    await api.bookTickets(5, 2);

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("/api/events/5/book");
    expect(init).toMatchObject({
      method: "POST",
      body: JSON.stringify({ tickets: 2 }),
      headers: { Authorization: "Bearer abc", "Content-Type": "application/json" },
    });
  });

  it("turns error responses into ApiError with the server message", async () => {
    mockFetch(409, { error: "This booking is already cancelled" });
    await expect(api.cancelBooking(1)).rejects.toEqual(new ApiError(409, "This booking is already cancelled"));
  });

  it("calls the unauthorized handler when a signed-in request gets 401", async () => {
    mockFetch(401, { error: "Invalid or expired token" });
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    setAuthToken("expired");

    await expect(api.myBookings()).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalled();
  });

  it("returns undefined for 204 responses", async () => {
    mockFetch(204);
    await expect(api.deleteEvent(3)).resolves.toBeUndefined();
  });

  it("reports a friendly error when the server is unreachable", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(api.listEvents()).rejects.toThrow("Cannot reach the server");
  });
});
