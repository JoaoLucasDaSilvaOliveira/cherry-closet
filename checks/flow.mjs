import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH,
});
const p = await browser.newPage();
const tmp = mkdtempSync(join(tmpdir(), "cherry-check-"));
const server = spawn(
  process.execPath,
  ["./node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "4185"],
  {
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: "4185",
      DATA_DIR: tmp,
      ADMIN_PASSWORD: "testonly",
      DATABASE_URL: "",
    },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
const deadline = Date.now() + 15000;
while (true) {
  if (server.exitCode !== null)
    throw Error("Falha ao iniciar servidor temporário");
  try {
    const res = await fetch("http://127.0.0.1:4185/api/shop");
    if (res.ok) break;
  } catch {}
  if (Date.now() >= deadline)
    throw Error("Falha ao iniciar servidor temporário");
  await new Promise((r) => setTimeout(r, 100));
}
import assert from "node:assert/strict";
const base = "http://127.0.0.1:4185",
  goto = (x) => p.goto(base + x),
  click = (t) => p.getByText(t, { exact: true }).first().click(),
  fill = (l, v) => p.getByLabel(l).first().fill(v);
p.setDefaultTimeout(3500);
await p.setViewportSize({ width: 390, height: 844 });
try {
  await goto("/admin");
  const manifestURL = await p
    .locator('link[rel="manifest"]')
    .getAttribute("href");
  const manifest = await (await fetch(base + manifestURL)).json();
  assert.equal(manifest.start_url, "/admin");
  assert.equal(manifest.display, "standalone");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.context().setOffline(true);
  await p.reload();
  await p.getByText("Sem conexão").waitFor();
  await p.context().setOffline(false);
  await click("Tentar novamente");
  await p.locator("#pass").waitFor();
  await p.evaluate(() => {
    const ev = new Event("beforeinstallprompt", { cancelable: true });
    ev.prompt = async () => {
      window.promptCalled = true;
    };
    ev.userChoice = Promise.resolve({ outcome: "dismissed" });
    window.dispatchEvent(ev);
  });
  await click("Instalar painel");
  assert.ok(await p.evaluate(() => window.promptCalled));
  await fill("Senha", "testonly");
  await click("Entrar");
  await p.getByLabel("Fechar").click();
  await click("Reservadas");
  assert.equal(await p.locator(".record").count(), 1);
  await click("Todas");
  await click("Campanhas");
  await click("Nova campanha");
  await fill("Nome da campanha", "Drop de primavera");
  const storyButton = p.getByRole("button", {
    name: "Criar story da campanha",
  });
  const saveCampaign = p.getByRole("button", { name: "Salvar", exact: true });
  assert.ok(await storyButton.isDisabled());
  assert.ok(await saveCampaign.isDisabled());
  await click("Nova peça do drop");
  await p.locator("input[type=file]").setInputFiles("public/ig2.webp");
  await fill("Nome da peça", "Saia de teste");
  await p.getByRole("button", { name: /Categoria •/ }).click();
  await p.locator("dialog[open]").getByText("Saias", { exact: true }).click();
  await p.getByRole("radio", { name: "Reservada" }).check();
  assert.equal(await p.locator(".statuses input:checked").count(), 1);
  await p.getByRole("radio", { name: "Disponível" }).check();
  await fill("Tamanho", "P");
  await fill("Cor", "Azul");
  await fill("Preço", "100");
  await fill("Custo privado", "35");
  await p.getByRole("button", { name: "Valor em reais" }).click();
  await fill("Desconto da peça", "12.50");
  await p.getByText(/Preço atual.*87,50/).waitFor();
  await p.getByRole("button", { name: "Porcentagem" }).click();
  await fill("Desconto da peça", "10");
  await p.getByText(/Preço atual.*90,00/).waitFor();
  await p.getByPlaceholder("https://…").fill("https://example.org/anuncio");
  await p.getByRole("radio", { name: "Sujeito a taxas" }).check();
  await click("Criar story");
  await p.locator(".preview img").waitFor();
  await fill("Título", "Peça da semana");
  await p.locator(".preview img").waitFor();
  const download = p.waitForEvent("download");
  await click("Baixar story");
  await (await download).saveAs(join(tmp, "story.png"));
  await p.locator("dialog[open] .close").click();
  await click("Legenda do post");
  await p.locator("dialog[open] textarea").waitFor();
  await p.locator("dialog[open] .close").click();
  await p.locator(".fitList button").first().click();
  await click("Confirmar peça no drop");
  await p.locator(".dropPiece").waitFor();
  assert.ok(await storyButton.isEnabled());
  await click("1 semana");
  await click("Nova peça do drop");
  await p.locator("input[type=file]").setInputFiles("public/ig3.webp");
  await fill("Nome da peça", "Segunda peça");
  await fill("Tamanho", "M");
  await fill("Cor", "Rosa");
  await fill("Preço", "30");
  await p.getByPlaceholder("https://…").fill("https://example.org/segunda");
  await p.getByRole("radio", { name: "Sem taxas" }).check();
  await click("Confirmar peça no drop");
  await p.getByText("Peças do drop (2)").waitFor();
  await click("Salvar");
  await click("Editar");
  assert.equal(
    (await (await fetch(base + "/api/shop")).json()).products.filter(
      (x) => x.name === "Saia de teste",
    ).length,
    0,
  );
  await goto("/");
  await click("Ver drops e promos");
  await p.locator(".campaignCard").first().waitFor();
  assert.equal(p.url(), base + "/drops");
  assert.equal(
    await p.locator(".closetReturn").getAttribute("href"),
    "/#closet",
  );
  await click("Ver detalhes do drop");
  await p.locator(".campaignHint").waitFor();
  assert.equal(await p.locator("main button, main article").count(), 0);
  await goto("/");
  await p.getByRole("button", { name: "Menu", exact: true }).click();
  await p.locator("#menu a[href='/drops']").click();
  await p.locator(".campaignCard").first().waitFor();
  assert.equal(p.url(), base + "/drops");
  await goto("/admin");
  await click("Campanhas");
  await click("Editar");
  const dateInput = (ms) => new Date(ms - 10800000).toISOString().slice(0, 16);
  await p.getByText("Peças do drop (2)").waitFor();
  await fill("Estreia", dateInput(Date.now() - 3600000));
  await click("Salvar");
  await click("Editar");
  await goto("/");
  await p.locator("article").first().waitFor();
  assert.equal(
    await p.locator("article").filter({ hasText: "Saia de teste" }).count(),
    0,
  );
  await goto("/descobrir");
  await p
    .locator(".dropBadge")
    .filter({ hasText: /Drop de primavera/ })
    .waitFor();
  await goto("/drops");
  await click("Ver peças do drop");
  await p.locator("article").filter({ hasText: "Saia de teste" }).waitFor();
  await p.locator("article").filter({ hasText: "Segunda peça" }).waitFor();
  await goto("/admin");
  await click("Campanhas");
  await click("Editar");
  await click("Excluir drop");
  await click("Excluir drop e peças");
  await p.getByText("Confirmar exclusão permanente").waitFor();
  await click("Cancelar");
  await p
    .locator(".dropRow")
    .filter({ hasText: "Segunda peça" })
    .getByText("Mover para o catálogo")
    .click();
  await click("Confirmar mudança");
  await click("Editar");
  await p.getByText("Peças do drop (1)").waitFor();
  await click("Mover para o catálogo");
  await p.getByText("Mover e excluir o drop").waitFor();
  await click("Cancelar");
  await fill("Entrada no catálogo", dateInput(Date.now() - 60000));
  await click("Salvar");
  await click("Editar");
  await goto("/");
  await p.locator("article").filter({ hasText: "Saia de teste" }).waitFor();
  await p.locator("article").filter({ hasText: "Segunda peça" }).waitFor();
  await goto("/admin");
  await click("Campanhas");
  await click("Nova campanha");
  await p.getByRole("button", { name: /Tipo • Drop/ }).click();
  await p
    .locator("dialog[open]")
    .getByText("Promoção", { exact: true })
    .click();
  await fill("Nome da campanha", "Promo de primavera");
  await fill("Início", "2026-01-01T12:00");
  await p.locator(".check").filter({ hasText: "Saia de teste" }).click();
  await fill("Desconto", "20");
  await p.getByRole("button", { name: "Valor em reais" }).click();
  await p.getByText(/Na divulgação.*20,00/).waitFor();
  await click("Por peça");
  await fill("Desconto de Saia de teste", "20");
  await p.getByText(/Na divulgação.*20%/).waitFor();
  await click("Salvar");
  await click("Editar");
  const campaignStory = p.waitForEvent("download");
  await click("Criar story da campanha");
  await p.locator(".preview img").waitFor();
  await click("Baixar story");
  await (await campaignStory).saveAs(join(tmp, "evento.png"));
  await goto("/drops");
  await click("Ver peças da promoção");
  await p.locator("article").first().waitFor();
  assert.equal(await p.locator("article").count(), 1);
  await goto("/bio");
  await p.locator('a[href^="/evento"]').click();
  await p.locator("article .love").click();
  await p.locator("article a").click();
  await p.getByText("Ver anúncio").waitFor();
  assert.equal(await p.locator(".platformFee").innerText(), "Sujeito a taxas");
  assert.equal(
    await p.locator("a.primary").getAttribute("href"),
    "https://example.org/anuncio",
  );
  assert.match(await p.locator("strong").innerText(), /80,00/);
  await p.locator(".fits a").first().waitFor();
  await goto("/favoritos");
  await p.locator("article").waitFor();
  await goto("/admin");
  await p
    .locator(".record")
    .filter({ hasText: "Saia de teste" })
    .getByText("Editar")
    .click();
  await click("Vendida");
  await fill("Plataforma da venda", "Shopee");
  assert.ok(await p.getByLabel("Data da venda").inputValue());
  await fill("Nome da cliente", "Ana Teste");
  await fill("Endereço completo", "Rua das Rosas, 12, Florianópolis, SC");
  await fill("Entrega na casa", "2028-04-12T16:30");
  await fill("Data da venda", "2025-04-12T14:00");
  await click("Salvar");
  await click("Entregas");
  await p.locator(".parcel").getByText("Ana Teste").waitFor();
  assert.ok(
    (await p.locator(".agenda a").getAttribute("href")).includes(
      "google.com/maps",
    ),
  );
  assert.ok(
    !(await (await fetch(base + "/api/shop")).text()).includes("Ana Teste"),
  );
  if (process.env.AGENDA_SCREEN)
    await p.screenshot({ path: process.env.AGENDA_SCREEN });
  p.once("dialog", (d) => d.accept());
  await click("Adiar entrega");
  await p.getByText("A combinar", { exact: true }).waitFor();
  await p.reload();
  await click("Entregas");
  await click("Retomar entrega");
  assert.equal(await p.getByLabel("Nome da cliente").inputValue(), "Ana Teste");
  assert.equal(await p.getByLabel("Entrega na casa").inputValue(), "");
  await fill("Entrega na casa", "2028-04-19T17:30");
  await click("Salvar entrega");
  await p.getByText("19/04/2028 às 17:30").waitFor();
  await click("Editar entrega");
  assert.equal(await p.getByText("Excluir peça").count(), 0);
  await click("Cancelar venda");
  await click("Manter venda");
  await click("Cancelar venda");
  await click("Confirmar cancelamento");
  await p.getByText(/Venda cancelada/).waitFor();
  const savedPiece = async () =>
    (await (await p.request.get(base + "/api/admin")).json()).products.find(
      (x) => x.name === "Saia de teste",
    );
  const returned = await savedPiece();
  assert.equal(returned.sold, false);
  assert.equal(returned.delivery, undefined);
  assert.equal(returned.received, undefined);
  await click("Desfazer");
  await p.locator(".parcel").waitFor();
  const restored = await savedPiece();
  assert.equal(restored.sold, true);
  assert.equal(restored.delivery.customer, "Ana Teste");
  assert.equal(restored.received, 80);
  await click("Marcar como entregue");
  await p.getByText(/Tudo em dia/).waitFor();
  await click("Financeiro");
  await p.locator(".balance strong").getByText(/45,00/).waitFor();
  assert.equal(await p.locator(".sale").count(), 4);
  await fill("Data de início", "2025-04-12");
  assert.equal(await p.locator(".sale").count(), 4);
  await click("Pesquisar");
  assert.equal(await p.locator(".sale").count(), 1);
  await fill("Data de fim", "2025-04-11");
  assert.ok(await p.getByRole("button", { name: "Pesquisar" }).isDisabled());
  await fill("Data de fim", "2025-04-12");
  for (const width of [320, 375, 390]) {
    await p.setViewportSize({ width, height: 844 });
    const dates = p.locator(".salesPeriod .dateDisplay");
    assert.deepEqual(
      await dates
        .allTextContents()
        .then((values) => values.map((value) => value.trim())),
      ["12/04/2025", "12/04/2025"],
    );
    assert.ok(
      await dates.evaluateAll(
        (fields) =>
          document.documentElement.scrollWidth === innerWidth &&
          fields.every((field) => {
            const rect = field.getBoundingClientRect();
            return (
              rect.left >= 0 &&
              rect.right <= innerWidth &&
              rect.height >= 44 &&
              field.scrollWidth <= field.clientWidth
            );
          }),
      ),
    );
  }
  await click("Pesquisar");
  assert.equal(await p.locator(".sale").count(), 1);
  await fill("Data de início", "");
  await fill("Data de fim", "2025-04-11");
  await click("Pesquisar");
  await p.getByText("Nenhuma venda neste período.").waitFor();
  await fill("Data de fim", "");
  await click("Pesquisar");
  assert.equal(await p.locator(".sale").count(), 4);
  await p
    .locator(".sale")
    .filter({ hasText: "Registrar recebimento" })
    .first()
    .click();
  await fill("Custo privado", "10");
  await fill("Valor recebido", "25");
  await p.getByRole("radio", { name: "Sem taxas" }).check();
  await fill("Plataforma da venda", "Instagram");
  await click("Salvar");
  await p.locator(".balance strong").getByText(/60,00/).waitFor();
  await click("Loja e bio");
  await click("Perfil e capa");
  await p.locator("input[type=file]").last().setInputFiles("public/ig1.webp");
  await p.locator('.line img[src^="/uploads"]').waitFor();
  await click("Salvar");
  await click("Links da bio");
  await click("Adicionar link");
  await p.getByPlaceholder("Plataforma").fill("Enjoei");
  await p.getByPlaceholder("https://…").fill("https://example.org/enjoei");
  await click("Salvar");
  await click("Categorias");
  await fill("Nova categoria", "Jeans");
  await click("Adicionar categoria");
  await click("Categorias");
  await p.getByLabel("Renomear Jeans").click();
  await fill("Renomear Jeans", "Denim");
  await click("Salvar nome");
  await click("Categorias");
  await p.getByLabel("Excluir Denim").click();
  p.once("dialog", (d) => d.accept());
  await click("Confirmar exclusão");
  await p.getByText("Perfil e capa").waitFor();
  await click("Sair");
  await p.getByText("Entrar").waitFor();
  await goto("/bio");
  await p.getByText("Enjoei").waitFor();
  await goto("/vendidas");
  await p.locator("article").first().waitFor();
  assert.equal(await p.locator(".heading button, .cats").count(), 0);
  await p.locator("article a").first().click();
  await p.locator(".crumb a").click();
  await p.waitForURL(base + "/vendidas");
  await p.locator(".closetReturn").click();
  await p.waitForURL(base + "/#closet");
  await goto("/favoritos");
  await p.locator("article a").first().click();
  await p.locator(".crumb a").click();
  await p.waitForURL(base + "/favoritos");
  await goto("/descobrir");
  const swipe = p.locator(".discover .swipe");
  await swipe.waitFor();
  const b = await swipe.boundingBox();
  await p.mouse.move(b.x + 90, b.y + 90);
  await p.mouse.down();
  await p.mouse.move(b.x + 195, b.y + 90, { steps: 5 });
  await p.mouse.up();
  const nextPiece = await p.locator(".swipeLink").getAttribute("href");
  await p.locator(".swipeLink").click();
  await p.locator(".crumb a").click();
  await p.waitForURL(base + "/descobrir");
  assert.equal(await p.locator(".swipeLink").getAttribute("href"), nextPiece);
  while (await swipe.count()) await click("Passar");
  await p.getByText("Seus favoritos").waitFor();
  assert.ok((await p.locator(".discover .line").count()) >= 2);
  for (const width of [320, 390, 768, 820, 1024, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    for (const path of [
      "/",
      "/bio",
      "/vendidas",
      "/favoritos",
      "/admin",
      "/peca/cherry-0",
      "/descobrir",
    ]) {
      await goto(path);
      await p.waitForSelector("main");
      if (path.startsWith("/peca/")) {
        const img = p.locator(".piecePhoto");
        await img.evaluate((el) => el.decode());
        assert.ok((await img.boundingBox()).height >= 240);
      }
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        0,
        path + " " + width,
      );
    }
  }
  await p.setViewportSize({ width: 360, height: 780 });
  await p.route("**/ig1.webp", (r) => r.abort());
  await goto("/peca/cherry-1");
  await p
    .locator('.piecePhoto[src="/thumb1.webp"]')
    .evaluate((el) => el.decode());
  await p.getByLabel("Ampliar foto").click();
  await p
    .locator('.fullPhoto[src="/thumb1.webp"]')
    .evaluate((el) => el.decode());
  console.log("OK");
} catch (e) {
  console.log(e, await p.locator("body").innerText());
  process.exitCode = 1;
}
await browser.close();
server.kill();
await once(server, "exit");
rmSync(tmp, { recursive: true });
