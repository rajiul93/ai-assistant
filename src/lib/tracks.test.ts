import { describe, expect, it } from "vitest";
import { confusionHref, isActiveHref, pickTrack, trackFromParam } from "./tracks";

describe("confusion tracks", () => {
  it("reads the track from the URL value", () => {
    expect(trackFromParam("job")).toBe("JOB");
    expect(trackFromParam("admission")).toBe("ADMISSION");
    expect(trackFromParam("other")).toBeNull();
    expect(trackFromParam(undefined)).toBeNull();
  });

  it("keeps to the user's own tracks, job first", () => {
    expect(pickTrack(["ADMISSION", "JOB"], "ADMISSION")).toBe("ADMISSION");
    expect(pickTrack(["ADMISSION", "JOB"], null)).toBe("JOB");
    expect(pickTrack(["ADMISSION"], "JOB")).toBe("ADMISSION");
  });

  it("highlights only the open track's menu item", () => {
    const params = new URLSearchParams("track=admission&status=clear");
    expect(isActiveHref(confusionHref("ADMISSION"), "/confusions", params)).toBe(true);
    expect(isActiveHref(confusionHref("JOB"), "/confusions", params)).toBe(false);
    expect(isActiveHref("/preliminary", "/preliminary/new", params)).toBe(true);
    expect(isActiveHref("/notes", "/confusions", params)).toBe(false);
  });
});
