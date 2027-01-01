import { render, screen } from "@testing-library/react";
import App from "./App";

jest.mock("quill/dist/quill.snow.css", () => ({}));
jest.mock("quill", () => jest.fn(() => ({ on: jest.fn(), root: { innerHTML: "" } })));

test("renders Notes App login and sign up tabs", async () => {
  render(<App />);
  expect(await screen.findByText(/Notes App/i)).toBeTruthy();
 expect(screen.getAllByText("Log In").length).toBeGreaterThanOrEqual(1);

  expect(screen.getByText("Sign Up")).toBeTruthy();
});
