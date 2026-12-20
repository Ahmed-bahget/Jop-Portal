/**
 * Authorization tests for the application controller.
 *
 * These are the two bugs that mattered: any logged-in user could list the
 * applicants of any job, and any logged-in user could change any
 * application's status. Both now require the recruiter who owns the company
 * behind the job.
 *
 * Run with:  node --test __tests__/
 * Requires MONGO_URI to point at a test database, and the models pointed at
 * it; nothing here talks to Cloudinary.
 */
import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { Application } from "../models/application.model.js";
import { Job } from "../models/job.model.js";
import { Company } from "../models/company.model.js";
import { User } from "../models/user.model.js";
import { getAplicants, updateStatus } from "../controller/application.controller.js";

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/jop-test";

// Minimal express-shaped fakes: the controllers only use req.id, req.params,
// req.body and the res helpers below.
function fakeRes() {
    const res = {
        statusCode: null,
        body: null,
        status(code) { this.statusCode = code; return this; },
        json(payload) { this.body = payload; return this; },
    };
    return res;
}

let owner, student, company, job, application;

test.before(async () => {
    await mongoose.connect(MONGO_URI);
    await Promise.all([User.deleteMany({}), Company.deleteMany({}), Job.deleteMany({}), Application.deleteMany({})]);

    owner = await User.create({ fullname: "Owner", email: "owner@test.dev", phoneNumber: 1, password: "x", role: "recruiter" });
    student = await User.create({ fullname: "Student", email: "student@test.dev", phoneNumber: 2, password: "x", role: "student" });
    company = await Company.create({ name: "Test Co", userId: owner._id });
    job = await Job.create({
        title: "Backend Developer", description: "d", requirements: ["node"],
        jobType: "Full Time", location: "Cairo", salary: 20000,
        experienceLevel: 1, position: 1, company: company._id, created_by: company._id,
    });
    application = await Application.create({ job: job._id, applicant: student._id });
});

test.after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

test("a student cannot list the applicants of a job they do not own", async () => {
    const res = fakeRes();
    await getAplicants({ id: student._id.toString(), params: { id: job._id.toString() } }, res);
    assert.equal(res.statusCode, 403);
    assert.match(res.body.message, /not allowed/i);
});

test("the recruiter who owns the company can list applicants", async () => {
    const res = fakeRes();
    await getAplicants({ id: owner._id.toString(), params: { id: job._id.toString() } }, res);
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.job);
});

test("a student cannot change the status of an application", async () => {
    const res = fakeRes();
    await updateStatus(
        { id: student._id.toString(), params: { id: application._id.toString() }, body: { status: "accepted" } },
        res
    );
    assert.equal(res.statusCode, 403);

    const unchanged = await Application.findById(application._id);
    assert.equal(unchanged.status, "pending");
});

test("the owning recruiter can change the status", async () => {
    const res = fakeRes();
    await updateStatus(
        { id: owner._id.toString(), params: { id: application._id.toString() }, body: { status: "accepted" } },
        res
    );
    assert.equal(res.statusCode, 201);

    const updated = await Application.findById(application._id);
    assert.equal(updated.status, "accepted");
});
