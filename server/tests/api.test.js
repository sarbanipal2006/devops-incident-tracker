const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();

const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../app");
const User = require("../models/user");

jest.setTimeout(30000);

const password = "test1234";
const dev = { name: "Dev User", email: "dev@test.com", password };
const admin = { name: "Admin User", email: "admin@test.com", password };

let devToken;
let adminToken;
let incidentId;

// dbName forces a separate test database, so real data is never touched
beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI, { dbName: "incidentdb_test" });
  await mongoose.connection.dropDatabase();
  await User.syncIndexes();
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});


describe("Auth", () => {
  test("registers a new user", async () => {
    const res = await request(app).post("/api/auth/register").send(dev);
    expect(res.status).toBe(201);
  });

  test("rejects a duplicate email", async () => {
    const res = await request(app).post("/api/auth/register").send(dev);
    expect(res.status).toBe(409);
  });

  test("rejects a wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: dev.email, password: "wrongpass" });
    expect(res.status).toBe(401);
  });

  test("logs in a developer and returns a token", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: dev.email, password });
    expect(res.status).toBe(200);
    expect(res.body.role).toBe("Developer");
    devToken = res.body.token;
  });

  test("logs in an admin", async () => {
    await request(app).post("/api/auth/register").send(admin);
    await User.updateOne({ email: admin.email }, { role: "Admin" });
    const res = await request(app).post("/api/auth/login").send({ email: admin.email, password });
    expect(res.body.role).toBe("Admin");
    adminToken = res.body.token;
  });
});

describe("Incidents", () => {
  test("blocks requests without a token", async () => {
    const res = await request(app).get("/api/incidents");
    expect(res.status).toBe(401);
  });

  test("developer can create an incident", async () => {
    const res = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${devToken}`)
      .send({ title: "Server down", description: "API not responding", severity: "High" });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("Open");
    incidentId = res.body._id;
  });

  test("rejects an invalid status", async () => {
    const res = await request(app)
      .put(`/api/incidents/${incidentId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "Hacked" });
    expect(res.status).toBe(400);
  });

  test("developer cannot delete an incident", async () => {
    const res = await request(app)
      .delete(`/api/incidents/${incidentId}`)
      .set("Authorization", `Bearer ${devToken}`);
    expect(res.status).toBe(403);
  });

  test("admin can delete an incident", async () => {
    const res = await request(app)
      .delete(`/api/incidents/${incidentId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });
});