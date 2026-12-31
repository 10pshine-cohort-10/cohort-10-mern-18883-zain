import { expect } from "chai";
import jwt from "jsonwebtoken";
import request from "supertest";
import sinon, { type SinonSandbox } from "sinon";
import { Types } from "mongoose";
import User from "../src/models/User";
import {
  comparePassword,
  hashPassword,
} from "../src/services/passwordService";
import { createTestApp, objectId, TEST_JWT_SECRET, tokenFor } from "./setup";

const app = createTestApp();
const validSignup = {
  name: "Alex Example",
  email: "alex@example.com",
  password: "correct-horse-battery",
};

describe("Authentication API (Mocha/Chai)", () => {
  let sandbox: SinonSandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
  });

  afterEach(() => {
    sandbox.restore();
  });

  it("registers a user without returning the stored password", async () => {
    const userId = new Types.ObjectId();
    const createUser = sandbox.stub(User, "create").resolves({
      _id: userId,
      ...validSignup,
      password: "hashed-password",
    } as never);

    const response = await request(app)
      .post("/api/auth/signup")
      .send(validSignup);

    expect(response.status).to.equal(201);
    expect(response.body).to.deep.equal({
      message: "Signup successful",
      user: {
        id: userId.toString(),
        name: validSignup.name,
        email: validSignup.email,
      },
    });
    expect(createUser.calledOnce).to.equal(true);
    const storedUser = createUser.firstCall.args[0] as {
      name: string;
      email: string;
      password: string;
    };
    expect(storedUser).to.include({
      name: validSignup.name,
      email: validSignup.email,
    });
    expect(storedUser.password).not.to.equal(validSignup.password);
    expect(await comparePassword(validSignup.password, storedUser.password)).to
      .equal(true);
  });

  it("logs in a user and returns a verifiable JWT", async () => {
    const userId = objectId();
    const hashedPassword = await hashPassword(validSignup.password);
    const user = {
      _id: new Types.ObjectId(userId),
      name: "Alex Example",
      email: validSignup.email,
      password: hashedPassword,
    };
    const findUser = sandbox.stub(User, "findOne").resolves(user as never);

    const response = await request(app).post("/api/auth/login").send({
      email: validSignup.email,
      password: validSignup.password,
    });

    expect(response.status).to.equal(200);
    expect(response.body).to.include({
      message: "Login successful",
    });
    expect(response.body.user).to.deep.equal({
      id: userId,
      name: user.name,
      email: user.email,
    });
    expect(findUser.calledOnce).to.equal(true);
    expect(findUser.firstCall.args[0]).to.deep.equal({
      email: validSignup.email,
    });

    const payload = jwt.verify(response.body.token, TEST_JWT_SECRET);
    expect(payload).to.have.property("sub", userId);
  });

  it("rejects unknown email and incorrect password with the same response", async () => {
    const findUser = sandbox.stub(User, "findOne").resolves(null as never);

    const response = await request(app).post("/api/auth/login").send({
      email: validSignup.email,
      password: validSignup.password,
    });

    expect(response.status).to.equal(401);
    expect(response.body).to.deep.equal({
      message: "Invalid email or password",
    });
    expect(findUser.calledOnce).to.equal(true);
  });

  it("rejects an incorrect password without revealing account details", async () => {
    const hashedPassword = await hashPassword(validSignup.password);
    const user = {
      _id: new Types.ObjectId(),
      name: "Alex Example",
      email: validSignup.email,
      password: hashedPassword,
    };
    sandbox.stub(User, "findOne").resolves(user as never);

    const response = await request(app).post("/api/auth/login").send({
      email: validSignup.email,
      password: "wrong-password",
    });

    expect(response.status).to.equal(401);
    expect(response.body).to.deep.equal({
      message: "Invalid email or password",
    });
  });

  it("validates signup and login request bodies", async () => {
    const createUser = sandbox.stub(User, "create");
    const findUser = sandbox.stub(User, "findOne");

    const signupResponse = await request(app)
      .post("/api/auth/signup")
      .send({ ...validSignup, email: "not-an-email" });
    const loginResponse = await request(app)
      .post("/api/auth/login")
      .send({ email: validSignup.email, password: " " });

    expect(signupResponse.status).to.equal(400);
    expect(signupResponse.body.errors).to.include(
      "Email must be a valid email address.",
    );
    expect(loginResponse.status).to.equal(400);
    expect(loginResponse.body.errors).to.include(
      "Password is required and must be a non-empty string.",
    );
    expect(createUser.notCalled).to.equal(true);
    expect(findUser.notCalled).to.equal(true);
  });

  it("returns a conflict response for an already registered email", async () => {
    const duplicateError = Object.assign(new Error("duplicate key"), {
      code: 11000,
    });
    sandbox.stub(User, "create").rejects(duplicateError);

    const response = await request(app)
      .post("/api/auth/signup")
      .send(validSignup);

    expect(response.status).to.equal(409);
    expect(response.body).to.deep.equal({
      message: "An account with this email already exists.",
    });
  });

  it("returns a generic error when user creation fails", async () => {
    sandbox.stub(User, "create").rejects(new Error("sensitive database detail"));

    const response = await request(app)
      .post("/api/auth/signup")
      .send(validSignup);

    expect(response.status).to.equal(500);
    expect(response.body).to.deep.equal({ message: "Internal server error." });
    expect(JSON.stringify(response.body)).not.to.include(
      "sensitive database detail",
    );
  });

  it("returns the authenticated user's public profile", async () => {
    const userId = objectId();
    const user = {
      _id: new Types.ObjectId(userId),
      name: "Alex Example",
      email: validSignup.email,
    };
    const select = sandbox.stub().resolves(user);
    const findById = sandbox
      .stub(User, "findById")
      .returns({ select } as never);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tokenFor(userId)}`);

    expect(response.status).to.equal(200);
    expect(response.body).to.deep.equal({
      user: {
        id: userId,
        name: user.name,
        email: user.email,
      },
    });
    expect(findById.calledOnceWithExactly(userId)).to.equal(true);
    expect(select.calledOnceWithExactly("name email")).to.equal(true);
  });
});
