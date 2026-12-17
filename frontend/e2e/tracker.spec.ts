import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // A production build may use a different API origin. Keep all test traffic local.
  await page.route("**/api/**", route => {
    const url = new URL(route.request().url());
    if (url.origin === "http://127.0.0.1:8419") return route.continue();
    return route.fetch({ url: `http://127.0.0.1:8419${url.pathname}${url.search}` }).then(response => route.fulfill({ response }));
  });
});

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: "wait" });
});

test("create, track, edit, reconnect and delete after clearing browser storage", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Buat pelacak baru" }).click();
  const code = await page.getByTestId("new-code").innerText();
  expect(code).toMatch(/^mt_[0-9a-f]{48}$/);
  await page.goto("/vacancies");
  const detail = page.getByRole("button", { name: "Detail Developer" });
  await detail.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(detail).toBeFocused();
  await detail.click();
  await page.getByText("Lacak lamaran", { exact: true }).click();
  await page.getByText(/Tersimpan · Lihat lamaran/).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Terkirim" }).click();
  await page.getByLabel("Catatan Pribadi").fill("Ingat wawancara");
  await page.getByRole("button", { name: "Simpan Perubahan" }).click();
  await expect(page.getByText("Ingat wawancara")).toBeVisible();
  await page.goto("/settings");
  await page.getByText("Keluar dari perangkat ini").click();
  await expect(page.getByText("Buat pelacak baru")).toBeVisible();
  await page.evaluate(() => localStorage.clear());
  await page.getByLabel("Kode akses pribadi").fill(code);
  await page.getByRole("button", { name: "Masuk dengan kode" }).click();
  await page.getByText("Lihat lamaran", { exact: true }).click();
  await expect(page.getByText("Ingat wawancara")).toBeVisible();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Hapus Lamaran" }).click();
  await expect(page.getByText("Belum Ada Lamaran Ditemukan")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Belum Ada Lamaran Ditemukan")).toBeVisible();
});

test("filters use matching totals and reset all controls", async ({ page }) => {
  await page.goto("/vacancies");
  await expect(page.getByText("2 lowongan ditemukan")).toBeVisible();
  await page.getByRole("button", { name: /Peluang tinggi/ }).click();
  await expect(page.getByText("1 lowongan ditemukan")).toBeVisible();
  await expect(page.getByRole("button", { name: "Detail Analyst" })).toHaveCount(0);
  await page.locator("#batch_select").selectOption("Batch 2 2026");
  await page.locator("#sort_by_select").selectOption("kuota_desc");
  await expect(page.getByText("Tidak Ada Lowongan Ditemukan")).toBeVisible();
  await page.getByRole("button", { name: "Reset Filter" }).first().click();
  await expect(page.locator("#batch_select")).toHaveValue("ALL");
  await expect(page.locator("#sort_by_select")).toHaveValue("default");
  await expect(page.getByText("2 lowongan ditemukan")).toBeVisible();
});

test("dashboard reload recovers after API failure", async ({ page }) => {
  await page.route("**/api/dashboard", route => route.fulfill({ status: 503, body: "offline" }), { times: 1 });
  await page.goto("/");
  await page.getByRole("button", { name: "Coba Lagi" }).click();
  await expect(page.getByText("Ringkasan magang")).toBeVisible();
});

test("admin requires preview and protects tracked vacancies", async ({ page }) => {
  await page.goto("/admin");
  await page.getByLabel("PIN Super Admin").fill("test-only");
  await page.locator('button[type="submit"]').click();
  const clean = page.getByRole("button", { name: "Bersihkan Data Lama" });
  await expect(clean).toBeDisabled();
  await page.getByText("Cek Estimasi Data").click();
  await clean.click();
  await expect(page.getByRole("dialog")).toContainText("Selalu aktif");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Keluar Admin" }).click();
  await expect(page.getByLabel("PIN Super Admin")).toBeVisible();
});

for (const width of [360, 1280]) {
  test(`layout and navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    for (const path of ["/", "/applications", "/vacancies", "/admin", "/settings"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBeTruthy();
      await expect(page.locator("main")).not.toContainText("Terjadi Kesalahan pada Aplikasi");
      if (process.env.TRACKER_SCREENSHOTS) await page.screenshot({ path: `test-results/${width}-${path.slice(1) || "dashboard"}.png` });
    }
    if (width === 360) {
      await page.getByRole("button", { name: "Menu navigasi" }).click();
      await page.getByText("Daftar Lowongan", { exact: true }).click();
      await expect(page.getByLabel("Cari lowongan")).toBeVisible();
      await expect(page.getByText("2 lowongan ditemukan")).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
}

test("expired sessions never use a legacy account identifier", async ({ page }) => {
  await page.goto("/settings");
  await page.evaluate(() => {
    localStorage.setItem("maganghub_account", "old@example.test");
    localStorage.setItem("user_session", "usr2_" + "a".repeat(48));
  });
  await page.goto("/applications");
  await expect(page.getByText("Buka pelacak pribadi")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("user_session"))).toBeNull();
  await page.reload();
  await expect(page.getByText("Buka pelacak pribadi")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("user_session"))).toBeNull();
});

test("a failed vacancy request is recoverable", async ({ page }) => {
  await page.route("**/api/vacancies?*", route => route.fulfill({ status: 503, body: "unavailable" }), { times: 1 });
  await page.goto("/vacancies");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("HTTP 503");
  await expect(page.getByText("Tidak Ada Lowongan Ditemukan")).toHaveCount(0);
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByText("2 lowongan ditemukan")).toBeVisible();
});

test("editing errors preserve the draft and allow retry", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Buat pelacak baru" }).click();
  await expect(page.getByTestId("new-code")).toBeVisible();
  await page.getByLabel("Data lamaran (maksimal 500)").fill('[{"lowongan_id":"mh1","status":"TERKIRIM"}]');
  await page.getByRole("button", { name: "Impor JSON" }).click();
  await expect(page.getByText("1 lamaran diimpor.")).toBeVisible();
  await page.goto("/applications");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  const notes = page.getByLabel("Catatan Pribadi");
  await notes.fill("Catatan tetap ada");
  await page.route("**/api/applications/*", route => route.fulfill({ status: 503, json: { detail: "Coba lagi nanti" } }), { times: 1 });
  await page.getByRole("button", { name: "Simpan Perubahan" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Coba lagi nanti");
  await expect(notes).toHaveValue("Catatan tetap ada");
  await page.getByRole("button", { name: "Simpan Perubahan" }).click();
  await expect(page.getByText("Catatan tetap ada")).toBeVisible();
});

test("date filter uses WIB and history stays accessible when sync fails", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 820 });
  await page.goto("/vacancies");
  await expect(page.getByText(/Impor terakhir gagal/)).toBeVisible();
  await expect(page.getByText(/Pengamatan terbaru/)).toContainText("Lebih dari 7 hari");
  await page.getByLabel("Tanggal data (WIB)").fill("2025-11-01");
  await expect(page.getByText("1 lowongan ditemukan")).toBeVisible();
  await page.getByRole("button", { name: "Detail Developer" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/Arsip MagangHub Explorer/)).toBeVisible();
  await page.route("**/api/vacancies/1/history", route => route.fulfill({ status: 503, body: "offline" }), { times: 1 });
  await dialog.getByText("Riwayat kuota dan pelamar").click();
  await dialog.getByRole("button", { name: "Coba lagi" }).click();
  await expect(dialog.getByRole("row")).toHaveCount(3);
  await expect(dialog.locator("tbody tr").first()).toContainText("1 Nov 2025");
  await expect(dialog.locator("tbody tr").last()).toContainText("31 Okt 2025");
  expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth)).toBeTruthy();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Reset Filter" }).first().click();
  await expect(page.getByLabel("Tanggal data (WIB)")).toHaveValue("");
  await expect(page.getByText("2 lowongan ditemukan")).toBeVisible();
});
