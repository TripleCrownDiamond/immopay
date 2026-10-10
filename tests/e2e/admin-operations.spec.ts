import {expect, test} from "@playwright/test";

const monthsAgo = (n: number) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 10); };

test("owner runs the full rent cycle: property, tenant, lease, payment, receipt", async ({page}) => {
  test.setTimeout(180_000);
  await page.goto("/signup");
  await page.getByLabel("Nom complet").fill("Propriétaire Parcours");
  await page.getByLabel("Email").fill(`parcours-${crypto.randomUUID()}@immopay.test`);
  await page.getByLabel("Mot de passe").fill(`P-${crypto.randomUUID()}-9`);
  await page.getByRole("button", {name: "Créer mon compte"}).click();
  await expect(page).toHaveURL(/\/dashboard$/, {timeout: 35_000});
  await expect(page.getByRole("region", {name: "À faire"}).getByText("Ajouter votre premier bien")).toBeVisible();

  // Property with two units
  await page.goto("/properties/new");
  await page.getByLabel("Nom du bien").fill("Résidence Parcours");
  await page.getByLabel("Logements ou locaux").fill("A1\nA2");
  await page.getByRole("button", {name: "Ajouter le bien"}).click();
  await expect(page).toHaveURL(/\/properties\/[0-9a-f-]{36}$/, {timeout: 20_000});
  await expect(page.getByText("A2")).toBeVisible();

  // Tenant
  await page.goto("/tenants/new");
  await page.getByLabel("Nom complet").fill("Awa Parcours");
  await page.getByLabel("Email").fill(`awa-${crypto.randomUUID()}@immopay.test`);
  await page.getByLabel("Téléphone (facultatif)").fill("97 00 00 02");
  await page.getByRole("button", {name: "Ajouter le locataire"}).click();
  await expect(page).toHaveURL(/\/tenants$/, {timeout: 20_000});

  // Lease started two months ago: past dues are generated
  await page.goto("/leases/new");
  await page.getByLabel("Loyer mensuel (F CFA)").fill("50000");
  await page.getByLabel("Début du bail").fill(monthsAgo(2));
  await page.getByRole("button", {name: "Créer le bail"}).click();
  await expect(page).toHaveURL(/\/dues$/, {timeout: 20_000});
  await expect(page.getByText("En retard").first()).toBeVisible();

  // Reminders offer a WhatsApp link
  await page.goto("/messages");
  await expect(page.getByRole("link", {name: "WhatsApp"}).first()).toHaveAttribute("href", /^https:\/\/wa\.me\/22997000002\?text=/);

  // Record a bank deposit for two months: two receipts
  await page.goto("/payments/new");
  await page.getByText("Dépôt en banque").click();
  await page.getByLabel("Montant reçu (F CFA)").fill("100000");
  await page.getByRole("button", {name: "Enregistrer le paiement"}).click();
  await expect(page.getByText(/2 quittances générées/)).toBeVisible({timeout: 20_000});

  await page.goto("/receipts");
  await page.getByRole("link", {name: "Ouvrir"}).first().click();
  await expect(page.getByText("Quittance de loyer")).toBeVisible();
  await expect(page.getByRole("img", {name: "QR code de vérification"})).toBeVisible();

  // Reports and settings
  await page.goto("/reports");
  await expect(page.getByText("Attendu et encaissé par mois")).toBeVisible();
  await page.goto("/settings");
  await page.getByLabel("Banque").fill("Ecobank Bénin");
  await page.getByLabel("Titulaire").fill("Propriétaire Parcours");
  await page.getByLabel("RIB ou IBAN").fill("BJ066 01001 0012");
  await page.getByRole("button", {name: "Ajouter", exact: true}).click();
  await expect(page.getByText("Ecobank Bénin")).toBeVisible({timeout: 20_000});

  await page.setViewportSize({width: 375, height: 812});
  for (const path of ["/dashboard", "/properties", "/dues", "/payments", "/reports", "/messages"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(375);
  }
});
