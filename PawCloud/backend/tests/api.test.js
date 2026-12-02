const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createAppServer } = require("../server");

function makeTempDbPath() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pawcloud-test-"));
  return path.join(dir, "db.json");
}

async function startTestServer() {
  const dbPath = makeTempDbPath();
  const server = createAppServer(dbPath);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    dbPath,
    close: () =>
      new Promise((resolve) => {
        server.close(() => {
          fs.rmSync(path.dirname(dbPath), { recursive: true, force: true });
          resolve();
        });
      }),
  };
}

test("PawCloud HTTP API full flow: health, register, login, CRUD hewan, adopter, adopsi, logout", async () => {
  const srv = await startTestServer();
  try {
    // 1. Health check
    const healthRes = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, "ok");

    // 2. Unauthorized check
    const unauthRes = await fetch(`${srv.baseUrl}/api/hewan`);
    assert.equal(unauthRes.status, 401);

    // 3. Register new user
    const regRes = await fetch(`${srv.baseUrl}/api/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        namaLengkap: "Salman Baihaqi",
        email: "salman@pawcloud.app",
        nomorTelepon: "081299998888",
        peran: "Calon Adopter",
        kataSandi: "rahasia123",
      }),
    });
    assert.equal(regRes.status, 201);
    const regJson = await regRes.json();
    assert.equal(regJson.data.email, "salman@pawcloud.app");

    // 4. Login
    const loginRes = await fetch(`${srv.baseUrl}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "salman@pawcloud.app",
        kataSandi: "rahasia123",
      }),
    });
    assert.equal(loginRes.status, 200);
    const loginJson = await loginRes.json();
    assert.ok(loginJson.token);
    const authHeaders = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${loginJson.token}`,
    };

    // 5. Dashboard KPI
    const dashRes = await fetch(`${srv.baseUrl}/api/dashboard`, { headers: authHeaders });
    assert.equal(dashRes.status, 200);
    const dashJson = await dashRes.json();
    assert.equal(dashJson.data.kpi.totalHewan, 4);
    assert.equal(dashJson.data.kpi.totalAdopter, 5); // 4 seeded + 1 registered Calon Adopter

    // 6. CRUD Hewan
    const createPetRes = await fetch(`${srv.baseUrl}/api/hewan`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ nama: "Oreo", jenis: "Kucing", usia: "1 Tahun", status: "Tersedia" }),
    });
    assert.equal(createPetRes.status, 201);
    const createPetJson = await createPetRes.json();
    const petId = createPetJson.data.id;
    assert.equal(petId, "HW005");

    const updatePetRes = await fetch(`${srv.baseUrl}/api/hewan/${petId}`, {
      method: "PUT",
      headers: authHeaders,
      body: JSON.stringify({ usia: "1.5 Tahun" }),
    });
    assert.equal(updatePetRes.status, 200);
    const updatePetJson = await updatePetRes.json();
    assert.equal(updatePetJson.data.usia, "1.5 Tahun");

    // 7. CRUD Adopter
    const createAdopterRes = await fetch(`${srv.baseUrl}/api/adopter`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        namaLengkap: "Dewi Lestari",
        noTelepon: "081900001234",
        alamat: "Garut",
      }),
    });
    assert.equal(createAdopterRes.status, 201);
    const adopterId = (await createAdopterRes.json()).data.id;

    // 8. Create Adoption & Approve (#ID with encodeURIComponent)
    const createTrxRes = await fetch(`${srv.baseUrl}/api/adopsi`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ hewanId: petId, adopterId }),
    });
    assert.equal(createTrxRes.status, 201);
    const trxId = (await createTrxRes.json()).data.id;

    const approveRes = await fetch(
      `${srv.baseUrl}/api/adopsi/${encodeURIComponent(trxId)}/status`,
      {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ status: "Disetujui" }),
      }
    );
    assert.equal(approveRes.status, 200);

    // Check pet status became Diadopsi
    const petsAfter = await (await fetch(`${srv.baseUrl}/api/hewan?q=Oreo`, { headers: authHeaders })).json();
    assert.equal(petsAfter.data[0].status, "Diadopsi");

    // 9. Delete pet & adopter
    const delPetRes = await fetch(`${srv.baseUrl}/api/hewan/${petId}`, {
      method: "DELETE",
      headers: authHeaders,
    });
    assert.equal(delPetRes.status, 200);

    const delAdopterRes = await fetch(`${srv.baseUrl}/api/adopter/${adopterId}`, {
      method: "DELETE",
      headers: authHeaders,
    });
    assert.equal(delAdopterRes.status, 200);

    // 10. Logout invalidates token
    const logoutRes = await fetch(`${srv.baseUrl}/api/logout`, {
      method: "POST",
      headers: authHeaders,
    });
    assert.equal(logoutRes.status, 200);

    const afterLogoutRes = await fetch(`${srv.baseUrl}/api/hewan`, { headers: authHeaders });
    assert.equal(afterLogoutRes.status, 401);
  } finally {
    await srv.close();
  }
});
