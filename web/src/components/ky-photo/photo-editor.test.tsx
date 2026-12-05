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
    expect(ready).toHaveBeenLastCalledWith("data:image/jpeg;base64,site"),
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
