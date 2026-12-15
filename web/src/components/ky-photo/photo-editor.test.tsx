import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import * as images from "@/lib/ky/photo-image";
import { PhotoEditor } from "./photo-editor";

afterEach(() => vi.restoreAllMocks());

it("offers camera and library, masks faces first and only paints after enabling blur", async () => {
  const source = document.createElement("canvas");
  const file = new File(["photo"], "site.jpg");
  vi.spyOn(images, "readPhoto").mockResolvedValue(source);
  const mask = vi.spyOn(images, "maskFaces").mockResolvedValue(0);
  vi.spyOn(images, "jpegData").mockReturnValue("data:image/jpeg;base64,site");
  const paint = vi.spyOn(images, "obscure").mockImplementation(() => {});
  vi.spyOn(images, "prefetchFaceModel").mockImplementation(() => {});
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => ({ drawImage: vi.fn() }) as unknown as CanvasRenderingContext2D,
  );
  const ready = vi.fn();
  render(
    <PhotoEditor initial="" sample={false} onReady={ready} onBusy={vi.fn()} />,
  );
  expect(screen.getByLabelText("写真を撮る").getAttribute("capture")).toBe(
    "environment",
  );
  const library = screen.getByLabelText("写真を選ぶ");
  expect(library.hasAttribute("capture")).toBe(false);
  fireEvent.change(library, { target: { files: [file] } });
  await waitFor(() =>
    expect(ready).toHaveBeenLastCalledWith("data:image/jpeg;base64,site", 0),
  );
  expect(mask).toHaveBeenCalledWith(source);
  const preview = screen.getByLabelText("写真の手動ぼかし");
  preview.setPointerCapture = vi.fn();
  vi.spyOn(preview, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    width: 300,
    height: 150,
  } as DOMRect);
  fireEvent.pointerDown(preview, { clientX: 20, clientY: 20, pointerId: 1 });
  expect(paint).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "ぼかす" }));
  fireEvent.pointerDown(preview, { clientX: 20, clientY: 20, pointerId: 1 });
  fireEvent.pointerUp(preview);
  expect(paint).toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "外す" }));
  expect(screen.getByLabelText("写真を撮る")).toBeTruthy();
  expect(ready).toHaveBeenLastCalledWith("");
});

it("keeps the photo and turns manual blur on when automatic face blur fails", async () => {
  vi.spyOn(images, "readPhoto").mockResolvedValue(
    document.createElement("canvas"),
  );
  vi.spyOn(images, "maskFaces").mockRejectedValue(new Error("timeout"));
  vi.spyOn(images, "jpegData").mockReturnValue("data:image/jpeg;base64,raw");
  vi.spyOn(images, "prefetchFaceModel").mockImplementation(() => {});
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => ({ drawImage: vi.fn() }) as unknown as CanvasRenderingContext2D,
  );
  const ready = vi.fn();
  render(
    <PhotoEditor initial="" sample={false} onReady={ready} onBusy={vi.fn()} />,
  );
  // ページを開いただけでは先読みせず、写真を選ぼうとした時点で読む。
  expect(images.prefetchFaceModel).not.toHaveBeenCalled();
  fireEvent.pointerDown(screen.getByText("写真を選ぶ"));
  expect(images.prefetchFaceModel).toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("写真を選ぶ"), {
    target: { files: [new File(["photo"], "site.jpg")] },
  });
  await waitFor(() =>
    expect(ready).toHaveBeenLastCalledWith("data:image/jpeg;base64,raw", null),
  );
  expect(
    screen.getByRole("button", { name: "ぼかす" }).getAttribute("aria-pressed"),
  ).toBe("true");
});

it("shows a specific message for HEIC photos it cannot open", async () => {
  vi.spyOn(images, "readPhoto").mockRejectedValue(
    new Error(images.heicMessage),
  );
  vi.spyOn(images, "prefetchFaceModel").mockImplementation(() => {});
  const busy = vi.fn();
  render(
    <PhotoEditor initial="" sample={false} onReady={vi.fn()} onBusy={busy} />,
  );
  fireEvent.change(screen.getByLabelText("写真を選ぶ"), {
    target: { files: [new File(["x"], "IMG_1.HEIC", { type: "image/heic" })] },
  });
  await screen.findByText(images.heicMessage);
  expect(busy).toHaveBeenLastCalledWith(false);
});

it("does not run face detection on the bundled sample and never stays busy after leaving", async () => {
  const mask = vi.spyOn(images, "maskFaces");
  const prefetch = vi
    .spyOn(images, "prefetchFaceModel")
    .mockImplementation(() => {});
  vi.spyOn(images, "loadPhoto").mockReturnValue(new Promise(() => {}));
  const busy = vi.fn();
  const view = render(
    <PhotoEditor initial="" sample onReady={vi.fn()} onBusy={busy} />,
  );
  expect(busy).toHaveBeenLastCalledWith(true);
  view.unmount();
  expect(busy).toHaveBeenLastCalledWith(false);
  expect(mask).not.toHaveBeenCalled();
  expect(prefetch).not.toHaveBeenCalled();
});

it("decodes large photos already shrunk and names HEIC failures", async () => {
  const draw = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      ({ fillRect: vi.fn(), drawImage: draw }) as unknown as CanvasRenderingContext2D,
  );
  const close = vi.fn();
  const bitmap = vi.fn(async () => ({ width: 1280, height: 1707, close }));
  vi.stubGlobal("createImageBitmap", bitmap);
  try {
    const big = new File([new Uint8Array(2_000_001)], "big.jpg", {
      type: "image/jpeg",
    });
    const canvas = await images.readPhoto(big);
    expect(bitmap).toHaveBeenCalledWith(
      big,
      expect.objectContaining({ resizeWidth: 1280 }),
    );
    expect([canvas.width, canvas.height]).toEqual([960, 1280]);
    expect(close).toHaveBeenCalled();
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL: () => "blob:x",
      revokeObjectURL: () => {},
    });
    await expect(
      images.readPhoto(new File(["x"], "a.heic", { type: "image/heic" })),
    ).rejects.toThrow(images.heicMessage);
  } finally {
    vi.unstubAllGlobals();
  }
});
