import assert from "assert";
import app from "./app.js";
import { loadVehicleDataFromExcel } from "./services/vehicleLookupService.js";

const runTests = async () => {
  console.log("==========================================================");
  console.log("🧪 RUNNING VEHICLE NUMBER LOOKUP SYSTEM TEST SUITE");
  console.log("==========================================================\n");

  // Ensure Excel data is loaded
  const stats = loadVehicleDataFromExcel();
  console.log(
    `✔ Loaded Excel file: ${stats.totalRows} rows, ${stats.totalVehicleEntries} vehicle entries, ${stats.uniqueVehicles} unique plates, ${stats.duplicateNumbersCount} duplicate plates.\n`
  );
  assert(stats.totalRows > 1000, "Expected over 1,000 rows in Excel dataset");
  assert(stats.uniqueVehicles > 1000, "Expected over 1,000 unique vehicles indexed");

  // Start test server on an ephemeral port
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 0. Health check test
    {
      const res = await fetch(`${baseUrl}/api/health`);
      const body = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.dataStore.loaded, true);
      console.log("✅ [Health Check] GET /api/health returned 200 OK");
    }

    // 1. Search for an existing Vehicle 1 registration number
    {
      const res = await fetch(`${baseUrl}/api/vehicles/lookup/KA19MG3661`);
      const body = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.vehicleInfo.registrationNumber, "KA19MG3661");
      assert.strictEqual(body.data.vehicleInfo.vehicleSlot, "Vehicle 1");
      assert.strictEqual(body.data.vehicleInfo.vehicleType, "Four-Wheeler");
      assert.strictEqual(body.data.ownerInfo.fullName, "Dr Sudhir Prabhu H");
      assert.strictEqual(body.data.ownerInfo.department, "Community Medicine");
      console.log(
        `✅ [Scenario 1] Existing Vehicle 1 lookup (KA19MG3661 -> ${body.data.ownerInfo.fullName}, ${body.data.vehicleInfo.vehicleType})`
      );
    }

    // 2. Search for an existing Vehicle 2 registration number
    {
      const res = await fetch(`${baseUrl}/api/vehicles/lookup/KL24N2620`);
      const body = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.vehicleInfo.registrationNumber, "KL24N2620");
      assert.strictEqual(body.data.vehicleInfo.vehicleSlot, "Vehicle 2");
      assert(body.data.ownerInfo.fullName.length > 0, "Expected owner fullName for Vehicle 2");
      console.log(
        `✅ [Scenario 2] Existing Vehicle 2 lookup (KL24N2620 -> ${body.data.ownerInfo.fullName}, Slot: ${body.data.vehicleInfo.vehicleSlot}, Type: ${body.data.vehicleInfo.vehicleType})`
      );
    }

    // 3. Search using lowercase letters
    {
      const res = await fetch(`${baseUrl}/api/vehicles/lookup/ka19mg3661`);
      const body = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.data.vehicleInfo.registrationNumber, "KA19MG3661");
      assert.strictEqual(body.data.ownerInfo.fullName, "Dr Sudhir Prabhu H");
      console.log("✅ [Scenario 3] Lowercase input lookup (ka19mg3661 -> KA19MG3661)");
    }

    // 4. Search with spaces and hyphens
    {
      const resSpaces = await fetch(
        `${baseUrl}/api/vehicles/lookup/${encodeURIComponent("KA 19 MG 3661")}`
      );
      const bodySpaces = await resSpaces.json();
      assert.strictEqual(resSpaces.status, 200);
      assert.strictEqual(bodySpaces.data.vehicleInfo.registrationNumber, "KA19MG3661");

      const resHyphens = await fetch(
        `${baseUrl}/api/vehicles/lookup/${encodeURIComponent("ka-19-mg-3661")}`
      );
      const bodyHyphens = await resHyphens.json();
      assert.strictEqual(resHyphens.status, 200);
      assert.strictEqual(bodyHyphens.data.vehicleInfo.registrationNumber, "KA19MG3661");
      console.log(
        "✅ [Scenario 4] Spaces & hyphens normalization ('KA 19 MG 3661' & 'ka-19-mg-3661' -> KA19MG3661)"
      );
    }

    // 5. Search for a nonexistent registration number
    {
      const res = await fetch(`${baseUrl}/api/vehicles/lookup/KA99ZZ9999`);
      const body = await res.json();
      assert.strictEqual(res.status, 404);
      assert.strictEqual(body.success, false);
      assert(body.message.toLowerCase().includes("not found"));
      console.log(
        `✅ [Scenario 5] Nonexistent registration number (KA99ZZ9999 -> 404 "${body.message}")`
      );
    }

    // 6. Search with an empty / whitespace-only / symbol-only input
    {
      const resEmpty = await fetch(`${baseUrl}/api/vehicles/lookup`);
      const bodyEmpty = await resEmpty.json();
      assert.strictEqual(resEmpty.status, 400);
      assert.strictEqual(bodyEmpty.success, false);

      const resSymbols = await fetch(
        `${baseUrl}/api/vehicles/lookup/${encodeURIComponent("---   ")}`
      );
      const bodySymbols = await resSymbols.json();
      assert.strictEqual(resSymbols.status, 400);
      assert.strictEqual(bodySymbols.success, false);
      console.log(
        `✅ [Scenario 6] Empty / invalid input handling (-> 400 "${bodyEmpty.message}")`
      );
    }

    // 7. Verify that employee details correspond to the correct vehicle (including multi-vehicle employee & comma-separated cell)
    {
      const resMulti1 = await fetch(`${baseUrl}/api/vehicles/lookup/KA19MK3744`);
      const bodyMulti1 = await resMulti1.json();
      assert.strictEqual(resMulti1.status, 200);

      const resMulti2 = await fetch(`${baseUrl}/api/vehicles/lookup/KA19ME4028`);
      const bodyMulti2 = await resMulti2.json();
      assert.strictEqual(resMulti2.status, 200);
      assert.strictEqual(
        bodyMulti1.data.ownerInfo.fullName,
        bodyMulti2.data.ownerInfo.fullName
      );
      console.log(
        `✅ [Scenario 7] Employee details correspond accurately to both Vehicle 1 & Vehicle 2 and multi-plate cells (${bodyMulti1.data.ownerInfo.fullName})`
      );
    }

    // 8. Verify that duplicate registration numbers are handled safely and reported
    {
      const resDup = await fetch(`${baseUrl}/api/vehicles/lookup/KA19MN8123`);
      const bodyDup = await resDup.json();
      assert.strictEqual(resDup.status, 200);
      assert.strictEqual(bodyDup.data.isDuplicate, true);
      assert.strictEqual(bodyDup.data.duplicateCount, 2);
      assert(bodyDup.data.duplicateMessage.includes("Duplicate registration number detected"));
      assert.strictEqual(bodyDup.data.records.length, 2);
      console.log(
        `✅ [Scenario 8] Duplicate registration number handled safely (KA19MN8123 -> isDuplicate=${bodyDup.data.isDuplicate}, count=${bodyDup.data.duplicateCount})`
      );
    }

    // 9. Verify that sensitive document and payment information is NEVER returned
    {
      const res = await fetch(`${baseUrl}/api/vehicles/lookup/KA19MG3661`);
      const rawJson = await res.text();
      const forbiddenPatterns = [
        "drive.google.com",
        "billdesk.com",
        "rc copy",
        "photographs",
        "id card",
        "passport",
        "payment",
        "transaction",
        "declaration"
      ];
      for (const pattern of forbiddenPatterns) {
        assert(
          !rawJson.toLowerCase().includes(pattern),
          `Sensitive pattern "${pattern}" leaked in API response!`
        );
      }

      // Also verify static file exposure is blocked
      const resStaticExcel = await fetch(`${baseUrl}/data/vehicle-data.xlsx`);
      assert.notStrictEqual(resStaticExcel.status, 200);

      console.log(
        "✅ [Scenario 9] Security & Privacy verified: No sensitive URLs, documents, or payment fields leaked; Excel file is not publicly exposed"
      );
    }

    // 10. Verify static frontend serving from server/public and password gate protection
    {
      const resRoot = await fetch(`${baseUrl}/`);
      const textRoot = await resRoot.text();
      assert.strictEqual(resRoot.status, 200);
      assert(
        (resRoot.headers.get("content-type") || "").includes("text/html"),
        "Expected root route to serve HTML from server/public"
      );
      assert(
        textRoot.includes("Vehicle Number Lookup System"),
        "Expected root route HTML to contain application title"
      );

      // Verify bundled JS & CSS assets referenced in server/public/index.html are served properly
      const assetMatch = textRoot.match(/\/assets\/[^"'\s>]+/g) || [];
      assert(assetMatch.length >= 2, "Expected bundled JS and CSS asset links in index.html");
      for (const assetPath of assetMatch) {
        const resAsset = await fetch(`${baseUrl}${assetPath}`);
        assert.strictEqual(resAsset.status, 200, `Expected static asset ${assetPath} to return 200`);
      }

      // Verify SPA client-side route fallback returns index.html
      const resSpaRoute = await fetch(`${baseUrl}/vehicle-lookup`);
      const textSpaRoute = await resSpaRoute.text();
      assert.strictEqual(resSpaRoute.status, 200);
      assert(textSpaRoute.includes('<div id="root"></div>'));

      // Verify missing static asset returns 404 instead of index.html
      const resMissingAsset = await fetch(`${baseUrl}/assets/nonexistent-file.js`);
      assert.strictEqual(resMissingAsset.status, 404);

      // Test password protection middleware dynamically
      const { config } = await import("./config/env.js");
      config.accessPassword = "test-secret-password";
      try {
        const resUnauth = await fetch(`${baseUrl}/api/vehicles/lookup/KA19MG3661`);
        assert.strictEqual(resUnauth.status, 401);

        const resAuth = await fetch(`${baseUrl}/api/vehicles/lookup/KA19MG3661`, {
          headers: { "X-Access-Password": "test-secret-password" }
        });
        assert.strictEqual(resAuth.status, 200);
      } finally {
        config.accessPassword = "";
      }

      console.log(
        "✅ [Scenario 10] Static frontend serving (server/public), SPA fallback & ACCESS_PASSWORD protection verified"
      );
    }

    console.log("\n🎉 ALL 10 TEST SCENARIOS PASSED SUCCESSFULLY!");
  } finally {
    server.close();
  }
};

runTests().catch((err) => {
  console.error("❌ TEST FAILED:", err);
  process.exit(1);
});
