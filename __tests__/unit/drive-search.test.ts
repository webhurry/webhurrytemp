import { describe, expect, it } from "vitest";
import {
  detectPrivateOrBlockedDriveHtml,
  parseEmbeddedFolderHtml,
  parseGoogleDriveUrl,
  rankDriveEntries,
  type DriveEntry,
} from "@/lib/drive-search";

describe("Google Drive Search Utilities", () => {
  it("parses folder, file, Docs links and rejects non-Google SSRF targets", () => {
    const folder = parseGoogleDriveUrl(
      "https://drive.google.com/drive/u/0/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz?usp=sharing"
    );
    expect(folder.kind).toBe("folder");
    expect(folder.id).toBe("1AbCdEfGhIjKlMnOpQrStUvWxYz");

    const file = parseGoogleDriveUrl("https://drive.google.com/file/d/9XyZaBcDeFgHiJkLmNoPqRsTuVw/view");
    expect(file.kind).toBe("file");
    expect(file.downloadUrl).toBe(
      "https://drive.google.com/uc?export=download&id=9XyZaBcDeFgHiJkLmNoPqRsTuVw"
    );

    const sheet = parseGoogleDriveUrl(
      "https://docs.google.com/spreadsheets/d/2QwErTyUiOpAsDfGhJkLzXcVbNm/edit#gid=0"
    );
    expect(sheet.kind).toBe("sheet");
    expect(sheet.downloadUrl).toContain("export?format=xlsx");

    expect(() => parseGoogleDriveUrl("http://127.0.0.1:8080/secret")).toThrow(/Google Drive/);
    expect(() => parseGoogleDriveUrl("https://evil.example.com/drive/folders/12345678901")).toThrow(
      /Google Drive/
    );
  });

  it("extracts files & subfolders cleanly from public embeddedfolderview HTML", () => {
    const sampleHtml = `
      <html><body>
        <div class="flip-entry" id="entry-1FolderId00001234">
          <div class="flip-entry-visual"><a href="https://drive.google.com/drive/folders/1FolderId00001234"></a></div>
          <div class="flip-entry-title">Semester 4 Results</div>
          <div class="flip-entry-last-modified">Nov 12</div>
        </div>
        <div class="flip-entry" id="entry-2FileId000005678">
          <div class="flip-entry-visual"><a href="https://drive.google.com/file/d/2FileId000005678/view?usp=drivesdk"></a></div>
          <div class="flip-entry-title">Kishan_Nishad_2026_AdmitCard.pdf</div>
          <div class="flip-entry-last-modified">Dec 01</div>
        </div>
      </body></html>
    `;

    const entries = parseEmbeddedFolderHtml(sampleHtml);
    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({
      id: "1FolderId00001234",
      title: "Semester 4 Results",
      kind: "folder",
    });
    expect(entries[1]).toMatchObject({
      id: "2FileId000005678",
      title: "Kishan_Nishad_2026_AdmitCard.pdf",
      kind: "file",
      downloadUrl: "https://drive.google.com/uc?export=download&id=2FileId000005678",
    });
  });

  it("detects private/sign-in Drive HTML responses cleanly", () => {
    expect(
      detectPrivateOrBlockedDriveHtml(
        "<title>Sign in - Google Accounts</title>",
        "https://accounts.google.com/v3/signin"
      )
    ).toBe(true);
    expect(
      detectPrivateOrBlockedDriveHtml('<div class="flip-entry" id="entry-abc12345678">Ok</div>')
    ).toBe(false);
  });

  it("ranks closest matches accurately for full names, partial words, reversed order, and typos", () => {
    const entries: DriveEntry[] = [
      {
        id: "f1",
        title: "Verma_Rahul_Roll2045_Certificate.pdf",
        kind: "file",
        viewUrl: "https://drive.google.com/file/d/f1/view",
        downloadUrl: "https://drive.google.com/uc?export=download&id=f1",
      },
      {
        id: "f2",
        title: "Kishan_Nishad_Scorecard.pdf",
        kind: "file",
        viewUrl: "https://drive.google.com/file/d/f2/view",
        downloadUrl: "https://drive.google.com/uc?export=download&id=f2",
      },
      {
        id: "f3",
        title: "Kiran_Kumar_Notes.pdf",
        kind: "file",
        viewUrl: "https://drive.google.com/file/d/f3/view",
        downloadUrl: "https://drive.google.com/uc?export=download&id=f3",
      },
    ];

    // Reversed word order matches exact target cleanly
    const reversed = rankDriveEntries(entries, "Rahul Verma");
    expect(reversed[0]?.id).toBe("f1");

    // Typo tolerance ("Kishn" -> "Kishan")
    const fuzzy = rankDriveEntries(entries, "Kishn Nishad");
    expect(fuzzy[0]?.id).toBe("f2");

    // Roll number hit
    const roll = rankDriveEntries(entries, "2045");
    expect(roll[0]?.id).toBe("f1");
  });
});
