const { expect } = require("chai");
const request = require("supertest");
const app = require("../src/app");

describe("Backend API health & auth guard", function () {
  it("GET /api/health returns ok", async function () {
    const res = await request(app).get("/api/health");
    expect(res.status).to.equal(200);
    expect(res.body.status).to.equal("ok");
  });

  it("GET /api/notes rejects unauthenticated requests", async function () {
    const res = await request(app).get("/api/notes");
    expect(res.status).to.equal(401);
  });
});
