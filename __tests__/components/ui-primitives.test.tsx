import React from "react";
import { describe, expect, it, vi } from "vitest";
import { act, render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Tabs } from "@/components/ui/Tabs";
import { Accordion } from "@/components/ui/Accordion";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { I18nProvider } from "@/lib/i18n";

describe("Design System UI Primitives", () => {
  it("renders Button variants, disabled, and loading states", async () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Button variant="primary" onClick={onClick}>
        Merge PDF
      </Button>
    );
    const btn = screen.getByRole("button", { name: "Merge PDF" });
    await userEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button variant="destructive" isLoading loadingLabel="Working...">
        Delete
      </Button>
    );
    const loadingBtn = screen.getByRole("button", { name: "Working..." });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute("aria-busy", "true");
  });

  it("renders accessible ProgressBar and Tabs with arrow-key navigation", async () => {
    render(<ProgressBar value={45} label="Compressing PDF" />);
    const bar = screen.getByRole("progressbar", { name: "Compressing PDF" });
    expect(bar).toHaveAttribute("value", "45");

    const onChange = vi.fn();
    render(
      <Tabs
        ariaLabel="Split modes"
        tabs={[
          { id: "ranges", label: "Ranges" },
          { id: "interval", label: "Interval" },
          { id: "every", label: "Every Page" },
        ]}
        activeId="ranges"
        onChange={onChange}
      />
    );
    const firstTab = screen.getByRole("tab", { name: "Ranges" });
    firstTab.focus();
    fireEvent.keyDown(firstTab, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("interval");
  });

  it("toggles Accordion panels accessibly and handles ConfirmDialog", async () => {
    render(
      <Accordion
        items={[
          { question: "First question?", answer: "First answer." },
          { question: "Second question?", answer: "Second answer." },
        ]}
      />
    );
    const secondBtn = screen.getByRole("button", { name: "Second question?" });
    expect(secondBtn).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(secondBtn);
    expect(secondBtn).toHaveAttribute("aria-expanded", "true");

    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open={true}
        title="Delete page?"
        description="Confirm deletion."
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("validates magic bytes inside UploadDropzone", async () => {
    const onAccepted = vi.fn();
    render(
      <I18nProvider>
        <UploadDropzone
          acceptedExtensions={[".pdf"]}
          acceptedMimeTypes={["application/pdf"]}
          maxRecommendedMb={50}
          onFilesAccepted={onAccepted}
        />
      </I18nProvider>
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const emptyFile = new File([], "empty.pdf", { type: "application/pdf" });
    await act(async () => {
      fireEvent.change(input, { target: { files: [emptyFile] } });
    });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("0 bytes");
    expect(onAccepted).not.toHaveBeenCalled();

    const validPdf = new File([new TextEncoder().encode("%PDF-1.7\n1 0 obj\n")], "good.pdf", {
      type: "application/pdf",
    });
    await act(async () => {
      fireEvent.change(input, { target: { files: [validPdf] } });
    });
    await vi.waitFor(() => expect(onAccepted).toHaveBeenCalledWith([validPdf]));
  });
});
