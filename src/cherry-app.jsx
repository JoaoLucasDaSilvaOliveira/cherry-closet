"use client";

import { STORE_FAQS } from "../lib/seo.js";
import {
  campaignHighlights,
  campaignOffer,
  validOffer,
  priceFor,
} from "../pricing.js";
import React, {
  createContext,
  useContext,
  useState as state,
  useEffect as effect,
  useLayoutEffect,
  useRef,
} from "react";
import {
  Bell,
  Truck,
  MapPin,
  MessageCircle,
  ZoomIn,
  ShoppingBag,
  ChevronRight,
  Ruler,
  Check,
  Shirt,
  CalendarDays,
  Wallet,
  Store as ShopIcon,
  Share,
  Eye,
  EyeOff,
  Sparkles,
  ArrowDownUp,
  Heart,
  Search,
  SlidersHorizontal,
  ArrowDown,
  ArrowUpRight,
  Menu,
  X,
  Share2,
  ChevronDown,
  ArrowLeft,
  Camera,
  Trash2,
  Plus,
  Mail,
  Clock,
  Copy,
} from "lucide-react";
import {
  removeFromDrop,
  cancelSale,
  categories,
  display,
  phase,
  salesReport,
} from "../shop.js";
const money = (x) =>
  x.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const date = (x) =>
  new Date(x).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  });
const insta = "https://www.instagram.com/icherrycloset/";
const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : effect;
const RouteCtx = createContext({ route: "", id: "", campaigns: false });
const isAdminPath =
  typeof window !== "undefined" &&
  location.pathname.replace(/\/$/, "") === "/admin";
if (isAdminPath && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js", { scope: "/admin" })
    .catch(() => notice?.("Acesso offline indisponível."));
let promptEvent = null;
if (isAdminPath) {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    promptEvent = event;
    window.dispatchEvent(new Event("installchange"));
  });
  window.addEventListener("appinstalled", () => {
    promptEvent = null;
    window.dispatchEvent(new Event("installchange"));
  });
}
function Install() {
  const [ready, set] = state(false),
    [help, show] = state(false),
    [standalone, setStandalone] = state(false),
    [ios, setIos] = state(false);
  effect(() => {
    setStandalone(
      Boolean(
        navigator.standalone ||
          matchMedia("(display-mode: standalone)").matches,
      ),
    );
    setIos(
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    );
    const update = () => set(!!promptEvent);
    window.addEventListener("installchange", update);
    update();
    return () => window.removeEventListener("installchange", update);
  }, []);
  if (standalone) return null;
  return (
    <div className="install">
      <button
        type="button"
        className="pill"
        aria-expanded={help}
        onClick={async () => {
          if (!promptEvent) return show(!help);
          const event = promptEvent;
          promptEvent = null;
          set(false);
          try {
            await event.prompt();
            const choice = await event.userChoice;
            if (choice.outcome === "accepted") notice("Instalação aceita");
          } catch {
            show(true);
          }
        }}
      >
        <Share />
        {ready
          ? "Instalar painel"
          : ios
            ? "Como instalar no iPhone"
            : "Como instalar o painel"}
      </button>
      {help && (
        <p>
          {ios
            ? "No Safari, toque em Compartilhar, depois em Adicionar à Tela de Início. Ative Abrir como App da Web e toque em Adicionar."
            : "Procure “Instalar aplicativo” no menu do navegador. No iPhone, abra o painel no Safari e use Compartilhar → Adicionar à Tela de Início."}
        </p>
      )}
    </div>
  );
}
function useSearch(q, version, admin = false, initialIds = null) {
  const [result, set] = state(() =>
    initialIds && q.trim() ? { q, ids: initialIds } : null,
  );
  effect(() => {
    if (!q.trim()) return;
    let live = true;
    const timer = setTimeout(
      () =>
        api(
          "search?scope=" +
            (admin ? "admin" : "public") +
            "&q=" +
            encodeURIComponent(q),
        )
          .then((ids) => {
            if (live) set({ q, ids });
          })
          .catch(() => {
            if (live) notice("Erro ao buscar. Tente novamente.");
          }),
      admin ? 160 : 0,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q, version, admin]);
  return q.trim() ? (result?.q === q ? result.ids : []) : null;
}
function Group({ floating = false }) {
  return (
    <a
      className={floating ? "groupFloat" : "pill"}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Entrar no grupo do WhatsApp"
      href="https://chat.whatsapp.com/C3IqPRqu8wIGBt6HfGF85L?s=cl&p=i&iam=2"
    >
      <MessageCircle />
      {!floating && "Grupo no WhatsApp"}
    </a>
  );
}
const emptyRange = { start: "", end: "" };
const formatDay = (day) => day.split("-").reverse().join("/");

function SalesDate({ label, value, onChange }) {
  return (
    <label>
      {label}
      <span className="dateBox">
        <span className="dateDisplay" aria-hidden="true">
          <CalendarDays /> {value ? formatDay(value) : "dd/mm/aaaa"}
        </span>
        <input
          type="date"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </span>
    </label>
  );
}

function Finance({ real, edit, period, apply }) {
  const [draft, setDraft] = state(period);
  const { sales, count, received, cost } = salesReport(real, period);
  const pending = sales.length - count;
  const inverted = draft.start && draft.end && draft.start > draft.end;
  const summary = period.start
    ? "De " +
      formatDay(period.start) +
      " até " +
      (period.end ? formatDay(period.end) : "hoje")
    : period.end
      ? "Até " + formatDay(period.end)
      : "Todas as vendas";
  return (
    <section className="finance">
      <form
        className="salesPeriod"
        onSubmit={(e) => {
          e.preventDefault();
          if (!inverted) apply(draft);
        }}
      >
        <SalesDate
          label="Data de início"
          value={draft.start}
          onChange={(start) => setDraft({ ...draft, start })}
        />
        <SalesDate
          label="Data de fim"
          value={draft.end}
          onChange={(end) => setDraft({ ...draft, end })}
        />
        {inverted && (
          <span role="alert">
            A data de fim precisa ser igual ou posterior à data de início.
          </span>
        )}
        <div>
          <button
            type="button"
            className="pill"
            onClick={() => {
              setDraft(emptyRange);
              apply(emptyRange);
            }}
          >
            Limpar datas
          </button>
          <button className="primary" disabled={!!inverted}>
            <Search /> Pesquisar
          </button>
        </div>
      </form>
      <p className="hint" aria-live="polite">
        {summary} · Horário de Brasília
      </p>
      <div className="balance">
        <div>
          Resultado <strong>{money(received - cost)}</strong>
        </div>
        <div>
          Recebido<b>{money(received)}</b>
        </div>
        <div>
          Custos<b>{money(cost)}</b>
        </div>
      </div>
      <h3>Histórico de vendas ({sales.length})</h3>
      <p className="hint">
        {count} de {sales.length} com valor registrado
      </p>
      {pending > 0 && (
        <p className="pending">
          {pending} pendente{pending === 1 ? "" : "s"} de confirmação. Só
          valores recebidos e custos confirmados entram no resultado.
        </p>
      )}
      {!sales.length && <p>Nenhuma venda neste período.</p>}
      {sales.map((p) => {
        const missing = !Number.isFinite(p.received);
        return (
          <button className="sale" key={p.id} onClick={() => edit(p)}>
            <img src={thumb(p.photos[0])} alt="" />
            <div>
              <b>{p.name}</b>
              <span>
                {p.channel ||
                  (p.archived
                    ? "Importada do Instagram"
                    : "Canal não informado")}{" "}
                · {p.soldAt ? date(p.soldAt) : "Sem data"}
              </span>
              {missing ? (
                <span>Anunciado por {money(p.price)}</span>
              ) : (
                <span>
                  Recebido {money(p.received)} · Custo {money(p.cost)}
                </span>
              )}
              <strong>
                {missing
                  ? "Registrar recebimento"
                  : "Resultado " + money(p.received - p.cost)}
              </strong>
            </div>
            <ChevronRight />
          </button>
        );
      })}
    </section>
  );
}
async function api(name, data) {
  if (data instanceof File && data.size > 3900000) {
    const bitmap = await createImageBitmap(data);
    const ratio = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * ratio);
    canvas.height = Math.round(bitmap.height * ratio);
    canvas
      .getContext("2d")
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.84),
    );
    if (!blob || blob.size > 3900000) throw Error("Escolha uma foto menor.");
    data = new File([blob], "foto.jpg", { type: blob.type });
  }
  const res = await fetch(
    "/api/" + name,
    data === undefined
      ? {}
      : {
          method: "POST",
          headers: { "X-Cherry": "1" },
          body: data instanceof File ? data : JSON.stringify(data),
        },
  );
  const json = await res.json();
  if (!res.ok) throw Error(json.error || "Acesso restrito.");
  return json;
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    notice("Copiado ♡");
  } catch {
    prompt("Copie o texto abaixo", text);
  }
}
let notice;
function usePageBusy(busy) {
  useIsoLayoutEffect(() => {
    document.documentElement.setAttribute("aria-busy", String(busy));
    return () => document.documentElement.removeAttribute("aria-busy");
  }, [busy]);
}
export default function App({
  route = "",
  id = "",
  initialData,
  initialQuery = "",
  initialHits = null,
  initialTab = "",
}) {
  const [msg, set] = state("");
  const timer = useRef();
  notice = (t) => {
    set(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => set(""), 3600);
  };
  const campaigns = route === "drops" || route === "evento";
  return (
    <RouteCtx.Provider value={{ route, id, campaigns }}>
      {route === "admin" ? (
        <Admin initialTab={initialTab} />
      ) : (
        <Store
          initialData={initialData}
          initialQuery={initialQuery}
          initialHits={initialHits}
        />
      )}
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </RouteCtx.Provider>
  );
}
function thumb(photo) {
  return photo.replace(/^\/ig(\d+)\.webp$/, "/thumb$1.webp");
}
function Picker({ title, value, options, onPick, compact = false }) {
  const ref = useRef();
  const rows = options.map((x) => (typeof x === "string" ? [x, x] : x));
  const label = rows.find(([id]) => id === value)?.[1];
  return (
    <div className={compact ? "pickSort" : "picker"}>
      {!compact && <span>{title}</span>}
      <button
        type="button"
        className={compact ? "pill" : "pickButton"}
        aria-haspopup="dialog"
        aria-label={title + " • " + label}
        onClick={() => ref.current.showModal()}
      >
        <span>{label}</span>
        {compact ? <ArrowDownUp /> : <ChevronDown />}
      </button>
      <dialog
        className="choose"
        aria-label={title}
        ref={ref}
        onClick={(ev) => {
          ev.stopPropagation();
          if (ev.target === ref.current) ref.current.close();
        }}
      >
        <div className="inside">
          <button
            type="button"
            aria-label="Fechar opções"
            className="close"
            onClick={() => ref.current.close()}
          >
            <X />
          </button>
          <h2>{title}</h2>
          {rows.map(([id, label]) => (
            <button
              className="choice"
              type="button"
              aria-pressed={value === id}
              key={id}
              onClick={() => {
                onPick(id);
                ref.current.close();
              }}
            >
              {label}
              {value === id && <Check />}
            </button>
          ))}
        </div>
      </dialog>
    </div>
  );
}
function Categories({ s, save, back, busy }) {
  const [name, set] = state(""),
    [old, edit] = state(""),
    [remove, del] = state(""),
    [target, to] = state("");
  const list = s.categories || categories;
  const count = (k) => s.products.filter((p) => p.category === k).length;
  function commit(e) {
    e.preventDefault();
    const value = name.trim();
    const key = clean(value);
    if (
      !remove &&
      (!value ||
        key === "todas" ||
        list.some((k) => k !== old && clean(k) === key))
    )
      return notice("Escolha um nome diferente para a categoria.");
    const next = remove
      ? list.filter((k) => k !== remove)
      : old
        ? list.map((k) => (k === old ? value : k))
        : [...list, value];
    if (
      remove &&
      !confirm(
        "Excluir " +
          remove +
          "?" +
          (count(remove) ? " As peças vão para " + target + "." : ""),
      )
    )
      return;
    save({
      ...s,
      categories: next,
      products: s.products.map((p) =>
        p.category === (remove || old)
          ? { ...p, category: remove ? target : value }
          : p,
      ),
    });
  }
  return (
    <>
      <button onClick={back}>
        <ArrowLeft /> Loja e bio
      </button>
      <h2>Categorias</h2>
      <form onSubmit={commit}>
        {remove ? (
          <>
            <h3>Excluir {remove}</h3>
            {count(remove) > 0 && (
              <Picker
                title={"Mover peças (" + count(remove) + ") para"}
                value={target}
                options={list.filter((k) => k !== remove)}
                onPick={to}
              />
            )}
          </>
        ) : (
          <label>
            {old ? "Renomear " + old : "Nova categoria"}
            <input
              value={name}
              onChange={(e) => set(e.target.value)}
              required
              maxLength={40}
            />
          </label>
        )}
        <div className="row">
          <button className="primary" disabled={busy}>
            {remove
              ? "Confirmar exclusão"
              : old
                ? "Salvar nome"
                : "Adicionar categoria"}
          </button>
          {(old || remove) && (
            <button
              type="button"
              onClick={() => {
                del("");
                edit("");
                set("");
              }}
            >
              Cancelar
            </button>
          )}
        </div>
      </form>
      {list.map((k) => (
        <div key={k} className="line">
          <button
            onClick={() => {
              edit(k);
              set(k);
              del("");
              scrollTo(0, 0);
            }}
          >
            {k} ({count(k)})
          </button>
          <button
            aria-label={"Renomear " + k}
            onClick={() => {
              edit(k);
              set(k);
              del("");
              scrollTo(0, 0);
            }}
          >
            Editar
          </button>
          <button
            disabled={list.length === 1}
            aria-label={"Excluir " + k}
            onClick={() => {
              del(k);
              to(list.find((x) => x !== k));
              edit("");
              set("");
              scrollTo(0, 0);
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </>
  );
}
function discountText(value, unit) {
  return unit === "R$" ? money(value) : value.toLocaleString("pt-BR") + "%";
}
function campaignText(event) {
  const offers = event.highlights || [];
  if (!offers.length) return "";
  return (
    (offers.some((o) => o.upTo) ? "Até " : "") +
    offers.map((o) => discountText(o.value, o.unit)).join(" ou ") +
    " OFF"
  );
}
function Discount({ label, offer, change, required = false, price }) {
  const unit = offer?.unit || "%";
  const value = offer?.value;
  const valid = validOffer(offer, price || undefined, required);
  return (
    <div className="discountControl">
      <div className="discountInput">
        <label>
          {label} ({unit})
          <input
            type="number"
            inputMode="decimal"
            min={required ? 0.01 : 0}
            step="0.01"
            required={required}
            max={
              unit === "%"
                ? 99.99
                : price
                  ? Math.round(price * 100 - 1) / 100
                  : undefined
            }
            placeholder="0"
            value={value || ""}
            onChange={(e) => change({ unit, value: Number(e.target.value) })}
          />
        </label>
        <div
          className="unitSwitch"
          role="group"
          aria-label={"Unidade de " + label}
        >
          {["%", "R$"].map((u) => (
            <button
              key={u}
              type="button"
              aria-label={u === "%" ? "Porcentagem" : "Valor em reais"}
              aria-pressed={u === unit}
              onClick={() => change({ unit: u, value: value ?? 0 })}
            >
              {u}
            </button>
          ))}
        </div>
      </div>
      {!valid && (
        <p role="alert">
          Informe um desconto válido que mantenha o preço acima de zero.
        </p>
      )}
    </div>
  );
}

function Studio({ p, e, close }) {
  const ad = p.id === e?.id;
  const [title, rename] = state(p.name),
    [line, update] = state(
      ad
        ? date(e.start) + " • Brasília"
        : "Tam. " + p.size + "  •  " + money(p.final),
    ),
    [bottom, write] = state(
      ad && campaignText(e)
        ? campaignText(e) + "  •  @icherrycloset"
        : !ad && p.discount
          ? discountText(p.discount, p.unit) + " OFF  •  @icherrycloset"
          : "@icherrycloset",
    ),
    [photo, pick] = state(p.photos[0]),
    [color, tint] = state("#ffe3f2"),
    [pattern, check] = state(true),
    [image, render] = state(""),
    [err, error] = state(false);
  effect(() => {
    let stale = false;
    render("");
    error(false);
    story(photo, title, line, bottom, color, pattern)
      .then((url) => {
        if (!stale) render(url);
      })
      .catch(() => {
        if (!stale) error(true);
      });
    return () => {
      stale = true;
    };
  }, [photo, title, line, bottom, color, pattern]);
  return (
    <Modal close={close}>
      <div className="studio" aria-busy={!image && !err}>
        <h2>Criar story</h2>
        <div className="preview">
          {image ? (
            <img src={image} alt="Prévia do story" />
          ) : err ? (
            "Não foi possível abrir a imagem."
          ) : (
            "Preparando…"
          )}
        </div>
        <section>
          {p.photos.length > 1 && (
            <div className="thumbs">
              {p.photos.map((f, i) => (
                <button
                  type="button"
                  key={f}
                  aria-pressed={photo === f}
                  onClick={() => pick(f)}
                >
                  <img alt={"Foto " + (i + 1)} src={thumb(f)} />
                </button>
              ))}
            </div>
          )}
          <div className="row">
            {["#ffe3f2", "#fff2dc", "#e9f1e3", "#432339"].map((c, i) => (
              <button
                type="button"
                aria-label={["Rosa bebê", "Creme", "Verde", "Ameixa"][i]}
                aria-pressed={color === c}
                className="swatch"
                style={{ background: c }}
                key={c}
                onClick={() => tint(c)}
              />
            ))}
            <label className="check">
              <input
                type="checkbox"
                checked={pattern}
                onChange={() => check(!pattern)}
              />
              Xadrez
            </label>
          </div>
          {[
            [title, rename, "Título"],
            [line, update, "Detalhes"],
            [bottom, write, "Rodapé"],
          ].map(([v, fn, t]) => (
            <label key={t}>
              {t}
              <input
                maxLength={56}
                value={v}
                onChange={(e) => fn(e.target.value)}
              />
            </label>
          ))}
          <a
            className="primary"
            href={image || undefined}
            download={"cherry-" + p.id + ".png"}
          >
            Baixar story
          </a>
        </section>
      </div>
    </Modal>
  );
}
function Post({ p, close }) {
  const [text, set] = state(
    [
      p.sold
        ? "Já encontrou um lar ♡"
        : p.reserved
          ? "Reservada • Fila aberta ♡"
          : "Chegou no closet 🍒",
      p.name + " • Tam. " + p.size,
      p.description || [p.color, p.condition].join(" • "),
      p.measures && "Medidas em cm — " + p.measures,
      !p.sold &&
        (p.discount
          ? "De " +
            money(p.price) +
            " por " +
            money(p.final) +
            " · " +
            discountText(p.discount, p.unit) +
            " OFF"
          : money(p.final)),
      p.sold
        ? "Segue a Cherry para acompanhar o próximo drop!"
        : p.reserved
          ? "Comenta “fila” se quiser saber de uma desistência!"
          : "Gostou? Comenta “eu quero” ou abre o link da bio pra ver a peça ♡",
      "@icherrycloset #brechoonline #cherrycloset",
    ]
      .filter(Boolean)
      .join("\n\n"),
  );
  return (
    <Modal close={close}>
      <h2>Legenda do post</h2>
      <label>
        Edite antes de copiar
        <textarea
          rows={11}
          value={text}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button
        type="button"
        className="primary"
        disabled={!text.trim()}
        onClick={() => {
          copy(text);
          close();
        }}
      >
        Copiar legenda
      </button>
    </Modal>
  );
}
function Fits({ p, products, change, favs, toggle }) {
  const manual = p.look || [];
  const possible = products.filter(
    (x) => x.id !== p.id && !x.sold && !x.reserved && !x.demo,
  );
  const matches = possible.filter(
    (x) => manual.includes(x.id) || (!change && x.look?.includes(p.id)),
  );
  const extras = possible.filter(
    (x) =>
      !matches.includes(x) &&
      x.category !== p.category &&
      x.category !== "Vestidos" &&
      x.category !== "Outros" &&
      (p.category !== "Vestidos" ||
        ["Bolsas", "Calçados", "Acessórios", "Casacos"].includes(x.category)),
  );
  const picks = change
    ? possible
    : matches.length
      ? matches
      : extras.slice(0, 3);
  if (!change && !picks.length) {
    const alternatives = possible
      .filter((x) => p.category === x.category)
      .slice(0, 3);
    if (!alternatives.length) return null;
    picks.push(...alternatives);
  }
  const alt = !change && !matches.length && !extras.length;
  return (
    <section className="fits">
      <h3>{alt ? "No mesmo estilo" : "Complete o look"}</h3>
      {change && (
        <p className="hint">
          Selecione as peças que combinam. A sugestão aparece nas duas fichas.
          Sem seleção, a loja sugere opções do catálogo.
        </p>
      )}
      <div className="fitList">
        {picks.map((x) => {
          const inner = (
            <>
              <img src={thumb(x.photos[0])} alt="" />
              <span>
                {x.name}
                <br />
                <b>
                  {money(x.final)} · {x.size}
                </b>
              </span>
            </>
          );
          return change ? (
            <button
              type="button"
              key={x.id}
              aria-pressed={manual.includes(x.id)}
              onClick={() =>
                change(
                  manual.includes(x.id)
                    ? manual.filter((id) => id !== x.id)
                    : [...manual, x.id],
                )
              }
            >
              {inner}
              {manual.includes(x.id) ? <Check /> : <Plus />}
            </button>
          ) : (
            <div key={x.id}>
              <a href={"/peca/" + x.id}>{inner}</a>
              <Favorite p={x} {...{ favs, toggle }} />
            </div>
          );
        })}
      </div>
      {!picks.length && <p>Cadastre mais uma peça para montar combinações.</p>}
    </section>
  );
}
function CatalogLink() {
  return (
    <a className="closetReturn" href="/#closet">
      <ArrowLeft /> Ver todas as peças do closet
    </a>
  );
}

function Discover({ products, favs, toggle }) {
  const [seen, set] = state([]),
    [dx, move] = state(0);
  const hydrated = useRef(false);
  useIsoLayoutEffect(() => {
    const saved = history.state?.seen;
    if (Array.isArray(saved) && saved.length) set(saved);
    hydrated.current = true;
  }, []);
  effect(() => {
    if (hydrated.current)
      history.replaceState({ ...history.state, seen }, "");
  }, [seen]);
  const start = useRef(null),
    face = useRef(null);
  const card = products.find(
    (p) => !seen.includes(p.id) && !p.sold && !p.reserved,
  );
  function decide(like) {
    if (!card) return;
    if (
      face.current &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const ghost = face.current.cloneNode(true);
      const box = face.current.getBoundingClientRect();
      const sign = like ? 1 : -1;
      ghost.setAttribute("aria-hidden", "true");
      Object.assign(ghost.style, {
        pointerEvents: "none",
        position: "fixed",
        top: box.top + "px",
        left: box.left + "px",
        width: box.width + "px",
        height: box.height + "px",
        zIndex: 4,
        animation: "none",
        transform: "none",
      });
      document.body.append(ghost);
      ghost
        .animate(
          [
            { transform: "rotate(" + dx / 24 + "deg)" },
            {
              transform:
                "translateX(" + sign * 110 + "%) rotate(" + sign * 15 + "deg)",
              opacity: 0,
            },
          ],
          { duration: 220, easing: "cubic-bezier(.23,1,.32,1)" },
        )
        .finished.finally(() => ghost.remove());
    }
    if (like && !favs.includes(card.id)) toggle(card.id);
    set([...seen, card.id]);
    move(0);
    start.current = null;
  }
  const saved = products.filter((p) => favs.includes(p.id));
  return (
    <main className={"discover wrap " + (card ? "playing" : "")}>
      <h2>{card ? "Garimpo rápido" : "Seus favoritos"}</h2>
      {card ? (
        <>
          <p>Direita para favoritar, esquerda para passar.</p>
          <div
            key={card.id}
            className="swipe"
            ref={face}
            style={{
              transform: "translateX(" + dx + "px) rotate(" + dx / 24 + "deg)",
            }}
            onPointerDown={(e) => {
              if (e.isPrimary) {
                start.current = e.clientX;
                e.currentTarget.setPointerCapture(e.pointerId);
              }
            }}
            onPointerMove={(e) => {
              if (e.isPrimary && start.current != null)
                move(e.clientX - start.current);
            }}
            onPointerCancel={() => {
              move(0);
              start.current = null;
            }}
            onPointerUp={(e) => {
              if (!e.isPrimary || start.current == null) return;
              const x = e.clientX - start.current;
              start.current = null;
              if (Math.abs(x) > 56) decide(x > 0);
              else move(0);
            }}
          >
            <img src={card.photos[0]} draggable="false" alt={card.name} />
            {card.drop && <span className="dropBadge">Drop · {card.drop}</span>}
            {Math.abs(dx) > 30 && <b>{dx > 0 ? "Amei" : "Passar"}</b>}
          </div>
          <a className="swipeLink" href={"/peca/" + card.id}>
            {card.name} · {card.size} <ArrowUpRight />
          </a>
          <Price p={card} />
          <div className="row">
            <button className="pill" onClick={() => decide(false)}>
              <X /> Passar
            </button>
            <button className="primary" onClick={() => decide(true)}>
              <Heart /> Favoritar
            </button>
          </div>
          <CatalogLink />
        </>
      ) : (
        <>
          {saved.map((p) => (
            <div className="line" key={p.id}>
              <img src={thumb(p.photos[0])} alt="" />
              <a href={"/peca/" + p.id}>
                {p.name} · <Price p={p} />
              </a>
              <Favorite {...{ p, favs, toggle }} />
            </div>
          ))}
          {!saved.length && <p>Nenhuma peça favorita ainda.</p>}
          {seen.length > 0 && (
            <button className="pill" onClick={() => set([])}>
              Garimpar de novo
            </button>
          )}
          <CatalogLink />
        </>
      )}
    </main>
  );
}

function Logo() {
  return (
    <a className="logo" href="/">
      <img src="/cherry.svg" alt="" />
      Cherry Closet
    </a>
  );
}
function Modal({ children, close }) {
  const ref = useRef();
  effect(() => {
    const el = ref.current;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      el.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onKeyDown={(e) => {
        if (
          e.key === "Enter" &&
          e.target.tagName === "INPUT" &&
          e.currentTarget.querySelector(".studio")
        )
          e.preventDefault();
      }}
      onCancel={close}
      onClick={(e) => e.target === ref.current && close()}
    >
      <div className="inside">
        <button
          type="button"
          className="close"
          aria-label="Fechar"
          onClick={close}
        >
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
function When({ e, now }) {
  const future = e.start > now,
    seconds = Math.ceil(((future ? e.start : e.end) - now) / 1000);
  return (
    <span>
      {future
        ? "Começa em "
        : e.type === "Drop"
          ? "O drop termina em "
          : e.end
            ? "Termina em "
            : "No ar"}
      {seconds > 0 &&
        [
          Math.floor(seconds / 86400) + "d",
          (Math.floor(seconds / 3600) % 24) + "h",
          (Math.floor(seconds / 60) % 60) + "min",
          (seconds % 60) + "s",
        ].join(" ")}
    </span>
  );
}
function Bio({ s, now }) {
  return (
    <main className="gingham bio">
      <Logo />
      <a href={insta}>@icherrycloset</a>
      <p>{s.about}</p>
      {s.events.map((e) => (
        <a key={e.id} className="primary" href={"/evento/" + e.id}>
          {e.name} {campaignText(e) && "• " + campaignText(e)}
          <When e={e} now={now} />
        </a>
      ))}
      <a className="primary" href="/#closet">
        Ver todas as peças do closet <ArrowUpRight />
      </a>
      <Group />
      {s.links.map((l, i) => (
        <a key={i} className="pill" href={l.url}>
          {l.label} <ArrowUpRight />
        </a>
      ))}
      <a className="pill" href="/descobrir">
        Garimpo rápido <Heart />
      </a>
      <a className="pill" href={insta}>
        Instagram <ArrowUpRight />
      </a>
    </main>
  );
}
function Header({ open, count }) {
  const { route, campaigns } = useContext(RouteCtx);
  const drawer = useRef(null);
  const [menu, toggle] = state(false);
  const close = () => drawer.current?.close();
  effect(() => {
    const wide = matchMedia("(min-width:936px)");
    const resize = () => {
      if (wide.matches) close();
    };
    wide.addEventListener("change", resize);
    return () => wide.removeEventListener("change", resize);
  }, []);
  const links = (
    <>
      <a href="/" className={!route ? "current" : ""}>
        Início
      </a>
      <a href="/#closet">Catálogo</a>
      <a className={route === "descobrir" ? "current" : ""} href="/descobrir">
        Garimpo rápido
      </a>
      <a className={campaigns ? "current" : ""} href="/drops">
        Drops e promos
      </a>
      <a className={route === "vendidas" ? "current" : ""} href="/vendidas">
        Vendidas
      </a>
      <button
        onClick={() => {
          close();
          open("about");
        }}
      >
        Sobre
      </button>
    </>
  );
  return (
    <header>
      <div className="bar wrap">
        <button
          className="hamb"
          aria-label="Menu"
          aria-controls="menu"
          aria-expanded={menu}
          onClick={() => {
            drawer.current.showModal();
            drawer.current.querySelector("nav").scrollTop = 0;
            toggle(true);
          }}
        >
          <Menu />
        </button>
        <Logo />
        <nav>{links}</nav>
        <div className="tools">
          <button aria-label="Buscar" onClick={() => open("search")}>
            <Search />
          </button>
          <a className="fav" aria-label="Favoritos" href="/favoritos">
            <Heart />
            {count > 0 && <small>{count}</small>}
          </a>
        </div>
      </div>
      <dialog
        id="menu"
        ref={drawer}
        aria-label="Menu da loja"
        onClose={() => toggle(false)}
        onClick={(e) => e.target === drawer.current && close()}
      >
        <div className="drawerBody">
          <div
            className="drawerTop"
            onClick={(e) => {
              if (e.target.closest("a,button")) close();
            }}
          >
            <Logo />
            <button aria-label="Fechar menu">
              <X />
            </button>
          </div>
          <nav onClick={close}>
            {links}
            <a href="/admin">Painel da loja</a>
            <a href="/favoritos">
              Favoritos <Heart />
            </a>
          </nav>
          <a className="drawerProfile" href={insta}>
            <img src="/cherry.svg" alt="" />
            @icherrycloset <ArrowUpRight />
          </a>
        </div>
      </dialog>
    </header>
  );
}
function Hero({ e, now, covers }) {
  return (
    <section className="hero gingham" data-enter="">
      <div className="scene">
        <figure>
          <img src={covers[0] || "/thumb0.webp"} alt="" />
          <span>
            <Heart />
          </span>
        </figure>
        <div className="intro">
          <div className="ornament">
            <img src="/cherry.svg" alt="" />
          </div>
          <h1 className={e ? "special" : ""}>{e ? e.name : "Cherry Closet"}</h1>
          {e ? (
            <p>
              <When e={e} now={now} />{" "}
              {campaignText(e) && " • " + campaignText(e)}
            </p>
          ) : (
            <p>Brechó online de peças novas e garimpos Y2K.</p>
          )}
          <div className="heroLinks">
            <a className="primary" href={e ? "/drops" : "#closet"}>
              {e ? "Ver drops e promos" : "Explorar garimpos"}
              {e ? <ArrowUpRight /> : <ArrowDown />}
            </a>
            <a href="/descobrir" className="quick">
              <Heart /> Garimpo rápido
            </a>
          </div>
        </div>
        <figure>
          <img src={covers[1] || "/thumb10.webp"} alt="" />
          <span>
            <Sparkles />
          </span>
        </figure>
      </div>
    </section>
  );
}
function Price({ p }) {
  return (
    <strong>
      {p.sold ? (
        "Vendida"
      ) : (
        <>
          {p.discount > 0 && <del>{money(p.price)}</del>} {money(p.final)}
        </>
      )}
    </strong>
  );
}
function Favorite({ p, favs, toggle }) {
  const on = favs.includes(p.id);
  return (
    <button
      className="love"
      aria-label={(on ? "Remover dos favoritos " : "Favoritar ") + p.name}
      aria-pressed={on}
      onClick={() => toggle(p.id)}
    >
      <Heart fill={on ? "currentColor" : "none"} />
    </button>
  );
}
function Bow() {
  return (
    <svg
      className="bow"
      viewBox="0 0 64 42"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M29 15C20 6 6 -2 4 9L2 19C1 28 19 22 29 18M35 15C44 6 58 -2 60 9L62 19C63 28 45 22 35 18M30 19Q22 33 11 34L18 35L18 40Q27 34 32 20M34 19Q42 33 53 34L46 35L46 40Q37 34 32 20M29 16L16 13M35 16L48 13" />
      <rect x="28" y="12" width="8" height="9" rx="3" fill="#f6b9c7" />
    </svg>
  );
}
function ProductPhoto({ src, name, zoom = false }) {
  const [failed, fail] = state(false);
  const [retry, refresh] = state(0);
  const fallback = thumb(src);
  const [low, setLow] = state(false);
  const [loading, setLoading] = state(true);
  const imgRef = useRef(null);
  effect(() => {
    const el = imgRef.current;
    if (!el || !el.complete) return;
    if (el.naturalWidth > 0) setLoading(false);
    else if (!low && fallback !== src) setLow(true);
    else fail(true);
  }, [src, fallback, low, retry]);
  if (failed)
    return (
      <div className="photoError" role="status">
        Não foi possível carregar a foto.
        <button
          className="pill"
          onClick={() => {
            refresh(retry + 1);
            setLoading(true);
            setLow(false);
            fail(false);
          }}
        >
          Tentar novamente
        </button>
      </div>
    );
  return (
    <img
      ref={imgRef}
      className={zoom ? "fullPhoto" : "piecePhoto"}
      src={(low ? fallback : src) + (retry ? "?retry=" + retry : "")}
      width="900"
      height="1200"
      loading="eager"
      fetchPriority="high"
      alt={name}
      aria-busy={loading}
      onLoad={() => setLoading(false)}
      onError={() => {
        if (!low && fallback !== src) setLow(true);
        else fail(true);
      }}
    />
  );
}
function ProductReturn({ sold }) {
  const fallback = sold ? "/vendidas" : "/#closet";
  const [backInfo, setBackInfo] = state({ label: "", href: fallback });
  useIsoLayoutEffect(() => {
    if (!document.referrer) return;
    let previous;
    try {
      previous = new URL(document.referrer);
    } catch {
      return;
    }
    const labels = {
      "/favoritos": "Favoritos",
      "/vendidas": "Vendidas",
      "/descobrir": "Garimpo rápido",
      "/": previous.searchParams.has("q") ? "Busca" : "Catálogo",
    };
    let label;
    if (previous.origin === location.origin) {
      label = labels[previous.pathname];
      if (/^\/evento\/[\w-]+$/.test(previous.pathname)) label = "Campanha";
      if (
        /^\/peca\/[\w-]+$/.test(previous.pathname) &&
        previous.pathname !== location.pathname
      )
        label = "Peça anterior";
    }
    if (label) {
      setBackInfo({
        label,
        href:
          previous.pathname +
          previous.search +
          (previous.pathname === "/" ? "#closet" : ""),
      });
    }
  }, [fallback]);
  const { label, href } = backInfo;
  function back(e) {
    if (
      !label ||
      history.length < 2 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    )
      return;
    e.preventDefault();
    history.back();
  }
  return (
    <a href={href} onClick={back}>
      <ArrowLeft />
      {label || (sold ? "Vendidas" : "Catálogo")}
    </a>
  );
}
function Product({ p, favs, toggle, s }) {
  const [photo, set] = state(0),
    [zoom, show] = state(false);
  effect(() => {
    document.title = (p?.name || "Peça indisponível") + " | Cherry Closet";
  }, [p?.name]);
  if (!p)
    return (
      <center>
        <h2>Peça indisponível</h2>
        <CatalogLink />
      </center>
    );
  const active = p.photos[photo] || p.photos[0];
  const channels = p.links.filter(
    (l) => !p.reserved || l.label === "Instagram",
  );
  const pix =
    channels.length > 0 &&
    channels.every((l) => l.label === "Instagram") &&
    p.id.startsWith("cherry-");
  const thumbs = p.photos.length > 1 && (
    <div className="thumbs">
      {p.photos.map((f, i) => (
        <button key={f} aria-pressed={active === f} onClick={() => set(i)}>
          <img src={thumb(f)} alt={"Foto " + (i + 1)} />
        </button>
      ))}
    </div>
  );
  return (
    <main className="wrap product">
      <div className="crumb">
        <ProductReturn sold={p.sold} />
        <ChevronRight />
        {p.category}
        <button aria-label="Copiar link" onClick={() => copy(location.href)}>
          <Share2 />
        </button>
        <Favorite {...{ p, favs, toggle }} />
      </div>
      <div className="productGrid">
        <div className="pieceGallery">
          <div className="photoFrame">
            <ProductPhoto key={active} src={active} name={p.name} />
            <button
              className="enlarge"
              aria-label="Ampliar foto"
              onClick={() => show(true)}
            >
              <span>
                <ZoomIn />
              </span>
            </button>
          </div>
          {thumbs}
        </div>
        <div className="summary">
          <div className="bowline">
            <Bow />
          </div>
          {p.drop && (
            <a className="pill" href={"/evento/" + p.event}>
              Drop · {p.drop} <ChevronRight />
            </a>
          )}
          <h1>{p.name}</h1>
          <div className="cost">
            <Price p={p} />
            {pix && <span>no Pix</span>}
            {p.reserved && <b>Reservada</b>}
          </div>
          <p>
            {p.description?.trim() ||
              p.category + " • " + p.color + " • Tamanho " + p.size}
          </p>
          <dl>
            {[
              ["Tamanho", p.size],
              ["Cor", p.color],
              ["Estado", p.condition],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {p.measures && (
            <div className="measure">
              <Ruler />{" "}
              <div>
                <b>Medidas em cm</b>
                <p>{p.measures}</p>
              </div>
            </div>
          )}
          {p.sold ? (
            <a className="primary" href="/#closet">
              Ver todas as peças do closet <ArrowUpRight />
            </a>
          ) : p.demo ? (
            <p>Peça de demonstração.</p>
          ) : (
            <>
              {channels.length > 0 && (
                <h2>{p.reserved ? "Fila de espera" : "Onde comprar"}</h2>
              )}
              {channels.map((l, i) => (
                <div className="platform" key={i}>
                  <div>
                    {l.label === "Instagram" ? <Camera /> : <ShoppingBag />}
                    <b>{l.label}</b>
                  </div>
                  <a
                    className="primary"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={l.url}
                  >
                    {l.label === "Instagram"
                      ? p.reserved
                        ? "Entrar na fila"
                        : "Ver publicação"
                      : "Ver anúncio"}
                    <ArrowUpRight />
                  </a>
                  {l.hasFees === true && (
                    <small className="platformFee">Sujeito a taxas</small>
                  )}
                </div>
              ))}
              <p className="hint">
                {p.reserved
                  ? "Esta peça está reservada. Aguarde a confirmação da Cherry."
                  : pix
                    ? "Comente “eu quero” na publicação para confirmar a disponibilidade com a Cherry."
                    : "Confirme o preço final, o frete e a disponibilidade na plataforma escolhida."}
              </p>
            </>
          )}
          <Fits
            p={p}
            products={s.products.filter((x) => !x.drop || x.event === p.event)}
            {...{ favs, toggle }}
          />
        </div>
      </div>
      {zoom && (
        <Modal close={() => show(false)}>
          <ProductPhoto key={active} src={active} name={p.name} zoom />
          {thumbs}
        </Modal>
      )}
    </main>
  );
}
const clean = (x) =>
  x
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
function Footer() {
  return (
    <footer>
      <Logo />
    </footer>
  );
}
function Store({ initialData, initialQuery = "", initialHits = null }) {
  const { route, id, campaigns } = useContext(RouteCtx);
  const [s, set] = state(initialData),
    [modal, open] = state(""),
    q = route ? "" : initialQuery,
    [cat, choose] = state("Todas"),
    [filters, filter] = state({}),
    [sort, order] = state("Recentes"),
    [now, tick] = state(initialData?.now ?? 0),
    [err, error] = state(false);
  const hydrated = useRef(false);
  usePageBusy(!s);
  useIsoLayoutEffect(() => {
    const h = history.state;
    if (h?.category) choose(h.category);
    if (h?.filters) filter(h.filters);
    if (h?.sort) order(h.sort);
    try {
      const saved = JSON.parse(localStorage.favs || "[]");
      if (Array.isArray(saved) && saved.length) save(saved);
    } catch {}
    hydrated.current = true;
  }, []);
  effect(() => {
    if (
      hydrated.current &&
      (!route || route === "favoritos" || route === "evento")
    )
      history.replaceState(
        { ...history.state, category: cat, filters, sort },
        "",
      );
  }, [cat, filters, sort]);
  const hits = useSearch(q, s?.version, false, initialHits);
  const [favs, save] = state([]);
  function toggle(k) {
    const f = favs.includes(k) ? favs.filter((x) => x !== k) : [...favs, k];
    save(f);
    try {
      localStorage.favs = JSON.stringify(f);
    } catch {
      notice("Favoritos disponíveis só nesta visita.");
    }
  }
  effect(() => {
    let delta = 0,
      next = 0;
    const load = async () => {
      try {
        const v = await api("shop");
        set(v);
        delta = v.now - Date.now();
        tick(v.now);
        next = Math.min(
          v.now + 120000,
          ...v.events.flatMap((e) => [e.start, e.end]).filter((x) => x > v.now),
        );
        error(false);
      } catch {
        error(true);
        next = Date.now() + 5000;
      }
    };
    load();
    const interval = setInterval(() => {
      const t = Date.now() + delta;
      if (t >= next) {
        next = Infinity;
        load();
      }
      tick(t);
    }, 1000);
    window.addEventListener("pageshow", load);
    return () => {
      clearInterval(interval);
      window.removeEventListener("pageshow", load);
    };
  }, []);
  effect(() => {
    if (s && location.hash === "#closet")
      document.getElementById("closet")?.scrollIntoView();
  }, [!!s]);
  if (!s)
    return (
      <center>
        {err ? "Sem conexão. Tentando de novo…" : "Carregando o closet…"}
      </center>
    );
  if (route === "bio")
    return (
      <>
        <Bio {...{ s, now }} />
        <Footer />
      </>
    );
  const event =
      route === "evento" ? s.events.find((e) => e.id === id) : undefined,
    waiting = event && event.start > now,
    showCollection = !campaigns || (event && !waiting),
    fav = route === "favoritos",
    sold = route === "vendidas",
    home = !route && !q;
  const all = s.products.filter((p) =>
    fav
      ? favs.includes(p.id)
      : sold
        ? p.sold
        : !p.sold && (campaigns ? event && p.event === event.id : !p.drop),
  );
  const results = all.filter(
    (p) =>
      (cat === "Todas" || p.category === cat) &&
      (!hits || hits.includes(p.id)) &&
      (!filters.size || filters.size === p.size) &&
      (!filters.color || filters.color === p.color) &&
      (!filters.max || p.final <= +filters.max),
  );
  if (sold) results.sort((a, b) => (b.soldAt || 0) - (a.soldAt || 0));
  if (hits) results.sort((a, b) => hits.indexOf(a.id) - hits.indexOf(b.id));
  if (sort !== "Recentes")
    results.sort(
      (a, b) => (a.final - b.final) * (sort === "Menor preço" ? 1 : -1),
    );
  const reset = () => {
    filter({});
    choose("Todas");
  };
  const active = Object.values(filters).filter(Boolean).length;
  return (
    <>
      <a className="skip" href="#content">
        Pular para o conteúdo
      </a>
      <a className="ribbon" href={insta}>
        Acompanhe os drops no <b>@icherrycloset</b> <ArrowUpRight />
      </a>
      <Header open={open} count={favs.length} />
      <div id="content" tabIndex="-1" />{" "}
      {err && <center>Sem conexão. Atualizando…</center>}
      {home && <Hero covers={s.covers} e={s.events[0]} now={now} />}
      {route === "descobrir" ? (
        <Discover products={s.products} {...{ favs, toggle }} />
      ) : route === "peca" ? (
        <Product
          p={s.products.find((p) => p.id === id)}
          {...{ s, favs, toggle }}
        />
      ) : route === "drops" ? (
        <main className="wrap narrow campaignList">
          <h2>Drops e promos</h2>
          {s.events.map((e) => {
            const future = e.start > now;
            const label = e.type === "Drop" ? "do drop" : "da promoção";
            const hasStock = s.products.some(
              (p) => p.event === e.id && !p.sold,
            );
            return (
              <a key={e.id} className="campaignCard" href={"/evento/" + e.id}>
                <div className="campaignMeta">
                  {e.type} · {future ? "Em breve" : "No ar"}
                  {campaignText(e) && " · " + campaignText(e)}
                </div>
                <h3>{e.name}</h3>
                {future && <span>{date(e.start)} (Brasília)</span>}
                {(future || e.end > now) && (
                  <div className="campaignTime">
                    <Clock />
                    <When e={e} now={now} />
                  </div>
                )}
                <span className="campaignLink">
                  {future || !hasStock ? "Ver detalhes " : "Ver peças "}
                  {label}
                  <ChevronRight />
                </span>
              </a>
            );
          })}
          {!s.events.length && (
            <p>Nenhum drop ou promoção agendado no momento.</p>
          )}
          <CatalogLink />
        </main>
      ) : (
        <main id="closet" className="wrap collection">
          {(fav || sold || q) && <CatalogLink />}
          {campaigns && (
            <a className="closetReturn" href="/drops">
              <ArrowLeft /> Voltar para drops e promos
            </a>
          )}
          <div className="heading">
            <h2>
              {fav
                ? "Favoritos"
                : sold
                  ? "Já encontraram um lar"
                  : campaigns
                    ? event?.name || "Drops e promos"
                    : q
                      ? "Busca por “" + q + "”"
                      : "Garimpos"}{" "}
              <i>
                <Heart />
              </i>
            </h2>
            {showCollection && !sold && all.length > 0 && (
              <div className="row">
                <button className="pill" onClick={() => open("filters")}>
                  <SlidersHorizontal /> Filtros {active || ""}
                </button>
                <Picker
                  compact
                  title="Ordenar"
                  value={sort}
                  onPick={order}
                  options={["Recentes", "Menor preço", "Maior preço"]}
                />
              </div>
            )}
          </div>
          {event && (
            <div className="event">
              {event.type} • {date(event.start)} (Brasília){" "}
              {campaignText(event) && " • " + campaignText(event)}
              {event.description && <p>{event.description}</p>}
              <div className="campaignTime">
                <Clock /> <When e={event} now={now} />
              </div>
              {waiting && (
                <p className="campaignHint">
                  {event.type === "Drop"
                    ? "As peças deste drop vão aparecer aqui assim que ele começar."
                    : "As peças com desconto vão aparecer aqui quando a promoção começar."}
                </p>
              )}
            </div>
          )}
          {campaigns && !event && (
            <p>Esta campanha não está mais disponível.</p>
          )}
          {showCollection && (
            <>
              {!sold && all.length > 0 && (
                <div className="cats">
                  {[
                    "Todas",
                    ...(s.categories || categories).filter((c) =>
                      all.some((p) => p.category === c),
                    ),
                  ].map((c) => (
                    <button
                      key={c}
                      className={"pill " + (cat === c ? "selected" : "")}
                      aria-pressed={cat === c}
                      onClick={() => choose(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid">
                {results.map((p) => (
                  <article key={p.id}>
                    <a href={"/peca/" + p.id}>
                      <div className="pic">
                        {p.reserved && !p.sold && <small>Reservada</small>}
                        <img
                          loading="lazy"
                          alt={p.name}
                          src={thumb(p.photos[0])}
                        />
                        {!p.reserved && p.discount > 0 && (
                          <small>−{discountText(p.discount, p.unit)}</small>
                        )}
                      </div>
                      <div className="title">
                        {p.name}
                        <span>{p.size}</span>
                      </div>
                      <Price p={p} />
                    </a>
                    <Favorite {...{ p, favs, toggle }} />
                  </article>
                ))}
              </div>
              {!results.length && (
                <center>
                  <p>
                    {fav && !all.length
                      ? "Toque no coração das peças para guardá-las aqui."
                      : campaigns && !all.length
                        ? "Nenhuma peça disponível nesta campanha."
                        : q
                          ? "Nenhuma peça encontrada para esta busca."
                          : sold
                            ? "Ainda não há peças vendidas."
                            : "Nenhuma peça por aqui ainda."}
                  </p>
                  {active || cat !== "Todas" ? (
                    <button className="pill" onClick={reset}>
                      Limpar filtros
                    </button>
                  ) : q ? (
                    <button className="pill" onClick={() => open("search")}>
                      Nova busca
                    </button>
                  ) : campaigns ? (
                    <CatalogLink />
                  ) : null}
                </center>
              )}
            </>
          )}
          {all.some((p) => p.demo) && (
            <center>Catálogo de demonstração • Imagens ilustrativas</center>
          )}
          {home && (
            <section className="faq wrap" aria-labelledby="faq-title">
              <h2 id="faq-title">Dúvidas frequentes</h2>
              {STORE_FAQS.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </section>
          )}
        </main>
      )}
      <Footer />
      {route !== "descobrir" && <Group floating />}
      {modal && (
        <Modal close={() => open("")}>
          {modal === "search" ? (
            <form action="/">
              <h2>Buscar no closet</h2>
              <input
                name="q"
                autoFocus
                placeholder="Nome, categoria ou cor"
                defaultValue={q}
              />
              <button className="primary">Buscar</button>
            </form>
          ) : modal === "about" ? (
            <>
              <Logo />
              <p>{s.about}</p>
              <a className="pill" href={insta}>
                @icherrycloset <ArrowUpRight />
              </a>
            </>
          ) : (
            <>
              <h2>Filtros</h2>
              {["size", "color"].map((k, i) => (
                <Picker
                  key={k}
                  title={i ? "Cor" : "Tamanho"}
                  value={filters[k] || ""}
                  onPick={(v) => filter({ ...filters, [k]: v })}
                  options={[["", "Qualquer"], ...new Set(all.map((p) => p[k]))]}
                />
              ))}
              <label>
                Preço máximo (R$)
                <input
                  type="number"
                  min="0"
                  value={filters.max || ""}
                  onChange={(e) => filter({ ...filters, max: e.target.value })}
                />
              </label>
              <div className="row">
                <button onClick={reset}>Limpar filtros</button>
                <button className="primary" onClick={() => open("")}>
                  Ver resultados ({results.length})
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
const localDate = (t) =>
  t ? new Date(t - 10800000).toISOString().slice(0, 16) : "";
const parseDate = (x) => (x ? Date.parse(x + ":00-03:00") : null);
async function story(photo, title, line, bottom, color, pattern) {
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  const ctx = c.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = "#f7b7c344";
  if (pattern)
    for (let i = 0; i < 1920; i += 88) {
      ctx.fillRect(i, 0, 44, 1920);
      ctx.fillRect(0, i, 1080, 44);
    }
  ctx.fillStyle = "#fffaf5";
  ctx.fillRect(75, 165, 930, 1590);
  ctx.fillStyle = "#931730";
  ctx.textAlign = "center";
  await document.fonts.load("140px Italianno");
  ctx.font = "140px Italianno";
  ctx.fillText("Cherry Closet", 540, 345);
  const im = new Image();
  im.src = photo;
  await im.decode();
  const r = Math.min(840 / im.width, 920 / im.height);
  ctx.drawImage(
    im,
    540 - (im.width * r) / 2,
    855 - (im.height * r) / 2,
    im.width * r,
    im.height * r,
  );
  ctx.font = "58px Fraunces";
  ctx.fillText(title, 540, 1410, 830);
  ctx.font = '50px "DM Sans"';
  ctx.fillText(line, 540, 1500, 820);
  ctx.font = '38px "DM Sans"';
  ctx.fillText(bottom, 540, 1650, 820);
  return c.toDataURL();
}
function Links({ links, set, fees = false }) {
  return (
    <div>
      {links.map((l, i) => (
        <div key={i}>
          <div className="line">
            {["label", "url"].map((k) => (
              <input
                key={k}
                required
                type={k === "url" ? "url" : "text"}
                pattern={k === "url" ? "https://.+" : undefined}
                value={l[k]}
                placeholder={k === "label" ? "Plataforma" : "https://…"}
                onChange={(e) =>
                  set(
                    links.map((x, j) =>
                      j === i ? { ...x, [k]: e.target.value } : x,
                    ),
                  )
                }
              />
            ))}
            <button
              type="button"
              aria-label="Remover link"
              onClick={() => set(links.filter((x) => x !== l))}
            >
              <X />
            </button>
          </div>
          {fees && (
            <fieldset className="linkFees">
              <legend>
                Taxas no anúncio {i + 1}
                {l.label && " · " + l.label}
              </legend>
              {[false, true].map((hasFees) => (
                <label className="pill" key={String(hasFees)}>
                  <input
                    type="radio"
                    name={`link-fees-${i}`}
                    required
                    checked={l.hasFees === hasFees}
                    onChange={() =>
                      set(
                        links.map((link, j) =>
                          i === j ? { ...link, hasFees } : link,
                        ),
                      )
                    }
                  />
                  {hasFees ? "Sujeito a taxas" : "Sem taxas"}
                </label>
              ))}
            </fieldset>
          )}
        </div>
      ))}
      <button
        type="button"
        className="pill"
        onClick={() => set([...links, { label: "", url: "" }])}
      >
        <Plus /> Adicionar link
      </button>
    </div>
  );
}
function newPiece(s) {
  return {
    id: crypto.randomUUID(),
    name: "",
    category: (s.categories || categories)[0],
    condition: "Excelente",
    cost: 0,
    photos: [],
    links: [{ label: "Shopee", url: "" }],
  };
}

function DropActions({ shop, drop, piece, close, save, busy, dirty }) {
  const [deleting, confirmDeletion] = state(false);
  const members = shop.products.filter((p) => p.event === drop.id);
  const unsold = members.filter((p) => !p.sold);
  const last = piece && !unsold.some((p) => p.id !== piece.id);
  function apply(deletePieces) {
    save(removeFromDrop(shop, drop.id, { pieceId: piece?.id, deletePieces }));
  }
  return (
    <Modal close={close}>
      <section className="dropActions">
        <h2>
          {piece
            ? "Mover para o catálogo?"
            : deleting
              ? "Excluir as peças também?"
              : "Excluir o drop?"}
        </h2>
        {piece ? (
          <>
            <p>
              “{piece.name}” sairá de “{drop.name}” e aparecerá agora no
              catálogo com o status atual.
            </p>
            {last && (
              <p>
                <b>O drop também será excluído</b> porque ficará sem peças à
                venda.
              </p>
            )}
          </>
        ) : (
          <>
            <p>
              <b>{drop.name}</b> · {unsold.length}{" "}
              {unsold.length === 1
                ? "peça disponível ou reservada"
                : "peças disponíveis ou reservadas"}
            </p>
            {deleting ? (
              <>
                <p>
                  O drop e as peças abaixo serão excluídos da loja. Esta ação é
                  permanente.
                </p>
                <ul>
                  {unsold.map((p) => (
                    <li key={p.id}>
                      {p.name} · {p.size}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              !!unsold.length && (
                <p>
                  Se escolher o catálogo, as peças aparecerão imediatamente,
                  mesmo antes da estreia.
                </p>
              )
            )}
          </>
        )}
        {members.length > unsold.length && (
          <p>Peças vendidas, vendas e entregas serão preservadas.</p>
        )}
        {dirty && (
          <p role="alert">
            Esta ação usa a última versão salva e descarta as alterações em
            rascunho.
          </p>
        )}
        {!deleting && (
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => apply(false)}
          >
            {piece
              ? last
                ? "Mover e excluir o drop"
                : "Confirmar mudança"
              : unsold.length
                ? "Excluir drop e mover para o catálogo"
                : "Excluir apenas o drop"}
          </button>
        )}
        {!piece && !!unsold.length && (
          <button
            type="button"
            className="pill"
            disabled={busy}
            onClick={() => (deleting ? apply(true) : confirmDeletion(true))}
          >
            <Trash2 />
            {deleting
              ? "Confirmar exclusão permanente"
              : "Excluir drop e peças"}
          </button>
        )}
        <button type="button" className="pill" disabled={busy} onClick={close}>
          Cancelar
        </button>
      </section>
    </Modal>
  );
}

function Editor({ kind, item, s, save, back, busy, nested = false }) {
  const product = kind === "products",
    event = kind === "events";
  const [studio, design] = state(false),
    [post, caption] = state(false);
  const [d, set] = state(item),
    [uploading, upload] = state(false);
  const [draftProducts, stage] = state(s.products);
  const [piece, editPiece] = state(null);
  const [action, setAction] = state(null);
  const drop = event && d.type === "Drop";
  const existing = event && s.events.some((e) => e.id === item.id);
  const day = 86400000;
  const end = drop && d.end === undefined ? d.start + day : d.end;
  const [ids, select] = state(
    s.products.filter((p) => p.event === d.id).map((p) => p.id),
  );
  const [offers, setOffers] = state(() =>
    Object.fromEntries(
      s.products
        .filter((p) => p.event === item.id && p.campaignOffer)
        .map((p) => [p.id, p.campaignOffer]),
    ),
  );
  const put = (key, v) => set((prev) => ({ ...prev, [key]: v }));
  const field = (key, title, type = "text", opts = {}) => {
    const time = type === "datetime-local";
    const props = {
      value: time ? localDate(d[key]) : (d[key] ?? ""),
      required: true,
      onChange: (e) =>
        put(
          key,
          time
            ? parseDate(e.target.value)
            : type === "number" && e.target.value !== ""
              ? +e.target.value
              : e.target.value,
        ),
      ...opts,
    };
    if (Array.isArray(type))
      return (
        <Picker
          title={title}
          options={type}
          value={d[key]}
          onPick={(v) => put(key, v)}
        />
      );
    return (
      <label>
        {title}
        {type === "area" ? (
          <textarea rows="4" {...props} />
        ) : (
          <input type={type} {...props} />
        )}
      </label>
    );
  };
  const cash = (key, title) =>
    field(key, title, "number", {
      min: key === "price" ? 0.01 : 0,
      step: 0.01,
    });
  function submit(remove = false) {
    if (remove && drop) return setAction({ drop: item });
    if (
      remove &&
      !confirm(
        product
          ? "Excluir a peça “" +
              d.name +
              "” do catálogo? " +
              (item.sold
                ? "A venda e a entrega também serão excluídas. Para cancelar só a entrega, use Entregas. "
                : "") +
              "Esta ação não pode ser desfeita."
          : "Excluir a campanha “" +
              d.name +
              "”? As peças continuarão no catálogo.",
      )
    )
      return;
    if (
      remove &&
      product &&
      !nested &&
      locked(item) &&
      !s.products.some(
        (p) => p.id !== item.id && p.event === item.event && !p.sold,
      )
    )
      return notice(
        "Esta é a última peça do drop. Edite ou exclua o drop em Campanhas.",
      );
    if (!remove && invalidDiscount)
      return notice("Revise os descontos das peças.");
    if (!remove && emptyCampaign)
      return notice("Selecione pelo menos uma peça.");
    if (!product && !event) return save({ ...s, ...d });
    const list = s[kind].filter((x) => x.id !== d.id);
    if (!remove) {
      const i = s[kind].findIndex((x) => x.id === d.id);
      list.splice(
        product && i >= 0 ? i : 0,
        0,
        drop ? { ...d, end, discount: 0, perItem: false } : d,
      );
    }
    if (product) {
      if (!remove && (!d.photos.length || (!d.sold && !d.links.length)))
        return notice("Inclua uma foto e um anúncio.");
      save({
        ...s,
        products: list.map((x) => {
          if (x.id === d.id) return x;
          const linked = !remove && d.look?.includes(x.id);
          if (linked && !x.look?.includes(d.id))
            return { ...x, look: [...(x.look || []), d.id] };
          if (!linked && x.look?.includes(d.id))
            return { ...x, look: x.look.filter((k) => k !== d.id) };
          return x;
        }),
        demo: s.products.some((x) => !x.demo) && s.demo,
      });
    } else {
      if (!remove && ((drop && !end) || (end && end <= d.start)))
        return notice("O fim precisa ser depois do início.");
      const products = (drop && !remove ? draftProducts : s.products).map(
        (p) =>
          !remove && (drop ? p.event === d.id : ids.includes(p.id))
            ? {
                ...p,
                event: d.id,
                campaignOffer: d.perItem ? offers[p.id] : undefined,
              }
            : p.event === d.id
              ? { ...p, event: "", campaignOffer: undefined }
              : p,
      );
      save({ ...s, events: list, products });
    }
  }
  const locked = (p) =>
    s.events.some(
      (e) => e.id === p.event && e.type === "Drop" && phase(e) !== "Encerrado",
    );
  const eligible = event
    ? drop
      ? draftProducts.filter((p) => p.event === d.id)
      : s.products.filter((p) => !p.demo && !p.sold && !locked(p))
    : [];
  const selected = eligible
    .filter((p) => drop || ids.includes(p.id))
    .map((p) => ({ ...p, campaignOffer: offers[p.id] }));
  const previewEvent = event && {
    ...d,
    end,
    highlights: campaignHighlights(d, selected),
  };
  const emptyCampaign = event && !selected.some((p) => !p.sold);
  const current = product && display(d, s.events);
  const campaign = s.events.find(
    (e) => e.id === d.event && phase(e) !== "Encerrado",
  );
  const invalidDiscount = event
    ? selected.some(
        (p) => !validOffer(campaignOffer(d, p), p.price, d.type === "Promoção"),
      )
    : product &&
      d.price &&
      (!validOffer(d.offer, d.price) ||
        (campaign &&
          !d.sold &&
          !validOffer(
            campaignOffer(campaign, d),
            d.price,
            campaign.type === "Promoção",
          )));
  if (piece) {
    const closePiece = () => {
      editPiece(null);
      scrollTo(0, 0);
    };
    return (
      <Editor
        key={piece.id}
        nested
        kind="products"
        item={piece}
        s={{
          ...s,
          products: draftProducts,
          events: [{ ...d, end }, ...s.events.filter((e) => e.id !== d.id)],
        }}
        busy={busy}
        back={closePiece}
        save={(data) => {
          stage(data.products);
          closePiece();
        }}
      />
    );
  }
  return (
    <form
      aria-busy={uploading}
      onSubmit={(e) => {
        e.preventDefault();
        if (!studio && !post) submit();
      }}
    >
      <button
        type="button"
        onClick={() => {
          if (
            (draftProducts === s.products &&
              JSON.stringify(d) === JSON.stringify(item) &&
              (!event ||
                !d.perItem ||
                selected.every(
                  (p) =>
                    JSON.stringify(p.campaignOffer) ===
                    JSON.stringify(
                      s.products.find((x) => x.id === p.id)?.campaignOffer,
                    ),
                )) &&
              JSON.stringify(ids) ===
                JSON.stringify(
                  s.products.filter((p) => p.event === d.id).map((p) => p.id),
                )) ||
            confirm("Descartar as mudanças?")
          )
            back();
        }}
      >
        <ArrowLeft /> Voltar sem salvar
      </button>
      <h2>
        {product
          ? "Ficha da peça"
          : event
            ? "Campanha"
            : kind === "bio"
              ? "Links da bio"
              : "Perfil e capa"}
      </h2>
      {product && (
        <>
          <div className="thumbs">
            {d.photos.map((f) => (
              <button
                className="photo"
                key={f}
                type="button"
                aria-label="Remover foto"
                disabled={uploading}
                onClick={() =>
                  put(
                    "photos",
                    d.photos.filter((x) => x !== f),
                  )
                }
              >
                <img src={f} alt="" />
                <X />
              </button>
            ))}
          </div>
          <label className="upload">
            <Camera />
            {uploading ? "Enviando…" : "Adicionar fotos"}{" "}
            <span>Até 8 fotos • A primeira será a capa</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={uploading}
              onChange={async (e) => {
                const files = [...e.target.files];
                e.target.value = "";
                upload(true);
                const photos = [...d.photos];
                try {
                  for (const file of files) {
                    if (photos.length === 8) break;
                    photos.push((await api("upload", file)).url);
                    put("photos", [...photos]);
                  }
                } catch (err) {
                  notice(err.message);
                } finally {
                  upload(false);
                }
              }}
            />
          </label>
          {field("name", "Nome da peça")}
          <div className="pair">
            {field("category", "Categoria", s.categories || categories)}
            {field("size", "Tamanho")}
            {field("color", "Cor")}
            {field("condition", "Estado de conservação")}
            {cash("price", "Preço (R$)")}
            {cash("cost", "Custo privado (R$)")}
          </div>
          {field("measures", "Medidas em cm", "text", { required: false })}
          {field("description", "Descrição e detalhes", "area", {
            required: false,
          })}
          {nested || locked(d) ? (
            <div>
              <p className="hint">Drop · {campaign?.name || "Nova estreia"}</p>
              {!nested && !item.sold && (
                <button
                  type="button"
                  className="pill"
                  onClick={() => setAction({ drop: campaign, piece: item })}
                >
                  Mover para o catálogo
                </button>
              )}
            </div>
          ) : (
            <Picker
              title="Campanha"
              value={d.event || ""}
              onPick={(v) =>
                set({
                  ...d,
                  event: v,
                  campaignOffer:
                    v === item.event ? item.campaignOffer : undefined,
                })
              }
              options={[
                ["", "Sem campanha"],
                ...s.events
                  .filter((e) => e.type === "Promoção" || e.id === d.event)
                  .map((e) => [e.id, e.name + " • " + phase(e)]),
              ]}
            />
          )}
          {!d.sold && (
            <section className="offerPanel">
              <Discount
                label="Desconto da peça"
                price={d.price}
                offer={d.offer}
                change={(v) => put("offer", v)}
              />
              {campaign?.perItem && (
                <Discount
                  label="Desconto na campanha"
                  price={d.price}
                  offer={d.campaignOffer}
                  required={campaign.type === "Promoção"}
                  change={(v) => put("campaignOffer", v)}
                />
              )}
              {campaign &&
                !campaign.perItem &&
                !!d.price &&
                !validOffer(campaignOffer(campaign), d.price) && (
                  <p role="alert">
                    O desconto da campanha precisa ser menor que o preço da
                    peça. Revise o preço ou a campanha.
                  </p>
                )}
              {campaign && !!d.price && !invalidDiscount && (
                <p>
                  A campanha aplica o maior desconto, sem acumular.{" "}
                  {phase(campaign) === "Em breve"
                    ? "Preço na abertura"
                    : "Preço na campanha"}{" "}
                  • {money(priceFor(d, campaign).final)}
                </p>
              )}
              {!!d.price && !invalidDiscount && (
                <b>Preço atual · {money(current.final)}</b>
              )}
            </section>
          )}
          <h3>Anúncios da peça</h3>
          <Links fees links={d.links} set={(l) => put("links", l)} />
          <h3>Disponibilidade</h3>
          <div
            className="statuses"
            role="radiogroup"
            aria-label="Disponibilidade"
          >
            {["Disponível", "Reservada", "Vendida"].map((name, i) => (
              <label key={name}>
                <input
                  type="radio"
                  name="status"
                  checked={i === (d.sold ? 2 : d.reserved ? 1 : 0)}
                  onChange={() =>
                    set({
                      ...d,
                      sold: i === 2,
                      soldAt: i === 2 ? Date.now() : undefined,
                      reserved: i === 1,
                      archived: false,
                      received: i === 2 ? current.final : undefined,
                    })
                  }
                />
                {name}
              </label>
            ))}
          </div>
          {d.sold &&
            field("soldAt", "Data da venda (Brasília)", "datetime-local", {
              required: !!item.soldAt || !item.sold,
            })}
          {d.sold && d.archived && (
            <button
              type="button"
              className="pill"
              onClick={() =>
                set({
                  ...d,
                  archived: false,
                  received: "",
                  cost: "",
                  channel: "",
                })
              }
            >
              Registrar recebimento
            </button>
          )}
          {d.sold && !d.archived && (
            <div className="pair">
              {cash("received", "Valor recebido (R$)")}
              {field("channel", "Plataforma da venda")}
            </div>
          )}
          {d.sold &&
            (d.delivery || !item.sold ? (
              <DeliveryForm
                optionalDate={item.delivery?.at === null}
                delivery={d.delivery}
                update={(value) => put("delivery", value)}
              />
            ) : (
              <button
                type="button"
                className="pill"
                onClick={() => put("delivery", { method: "home" })}
              >
                Agendar entrega
              </button>
            ))}
          <Fits
            p={d}
            products={s.products.map((p) => display(p, s.events))}
            change={(v) => put("look", v)}
          />
          <h3>Divulgação</h3>
          <div className="row">
            <button
              type="button"
              className="pill"
              disabled={
                !!invalidDiscount || !d.name || !d.photos.length || !d.price
              }
              onClick={() => design(true)}
            >
              <Camera /> Criar story
            </button>
            <button
              type="button"
              className="pill"
              disabled={!!invalidDiscount || !d.name || !d.price}
              onClick={() => caption(true)}
            >
              <Copy /> Legenda do post
            </button>
          </div>
        </>
      )}
      {event && (
        <>
          {field("name", "Nome da campanha", "text", { maxLength: 44 })}
          {existing ? (
            <p>{d.type}</p>
          ) : (
            <Picker
              title="Tipo"
              value={d.type}
              options={["Drop", "Promoção"]}
              onPick={(type) => {
                if (type === d.type) return;
                if (
                  draftProducts !== s.products &&
                  !confirm("Descartar as peças em rascunho para trocar o tipo?")
                )
                  return;
                stage(s.products);
                select([]);
                set({
                  ...d,
                  type,
                  end: undefined,
                  discount: 0,
                  perItem: false,
                });
              }}
            />
          )}
          <p>
            {drop
              ? "Cadastre as peças novas aqui. Na estreia, elas aparecem no drop e no Garimpo rápido. Ao fim do destaque, entram no catálogo."
              : "A promoção mantém as peças visíveis e aplica o desconto no início. Ajuste os preços nos anúncios também."}
          </p>
          {field("description", "Texto para as clientes", "area", {
            required: false,
          })}
          {drop ? (
            <>
              {field("start", "Estreia (Brasília)", "datetime-local", {
                onChange: (e) => {
                  const start = parseDate(e.target.value);
                  set({
                    ...d,
                    start,
                    end: start
                      ? start + (d.start ? end - d.start : day)
                      : undefined,
                  });
                },
              })}
              <div className="segments">
                {[1, 7].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={!d.start}
                    aria-pressed={end - d.start === day * n}
                    onClick={() => put("end", d.start + day * n)}
                  >
                    {n === 1 ? "1 dia" : "1 semana"}
                  </button>
                ))}
              </div>
              {field(
                "end",
                "Entrada no catálogo (Brasília)",
                "datetime-local",
                { value: localDate(end) },
              )}
              {end <= d.start && (
                <p role="alert">
                  A entrada no catálogo precisa ser depois da estreia.
                </p>
              )}
              <h3>Peças do drop ({selected.length})</h3>
              <button
                type="button"
                className="pill"
                onClick={() => {
                  editPiece({ ...newPiece(s), event: d.id });
                  scrollTo(0, 0);
                }}
              >
                <Plus /> Nova peça do drop
              </button>
              <p className="hint">
                Salve o drop para confirmar todas as peças.
              </p>
              {selected.map((p) => (
                <div className="dropRow" key={p.id}>
                  <button
                    type="button"
                    className="dropPiece"
                    onClick={() => {
                      editPiece(p);
                      scrollTo(0, 0);
                    }}
                  >
                    <img src={p.photos[0]} alt="" />
                    <span>
                      {p.name}
                      <br />
                      {money(p.price)} · {p.size}
                    </span>
                    <ChevronRight />
                  </button>
                  {existing && !p.sold && ids.includes(p.id) && (
                    <button
                      className="pill"
                      type="button"
                      onClick={() =>
                        setAction({
                          drop: item,
                          piece: s.products.find((x) => x.id === p.id),
                        })
                      }
                    >
                      Mover para o catálogo
                    </button>
                  )}
                </div>
              ))}
            </>
          ) : (
            <>
              {field("start", "Início (Brasília)", "datetime-local")}
              {field("end", "Fim opcional (Brasília)", "datetime-local", {
                required: false,
              })}
              <section className="offerPanel">
                <h3>Desconto da campanha</h3>
                <div className="segments">
                  {["Todas as peças", "Por peça"].map((label, i) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={!!d.perItem === !!i}
                      onClick={() =>
                        set({ ...d, perItem: !!i, discount: d.discount ?? 0 })
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {!d.perItem && (
                  <Discount
                    label="Desconto"
                    offer={campaignOffer(d)}
                    change={(o) =>
                      set({ ...d, unit: o.unit, discount: o.value ?? 0 })
                    }
                    required={d.type === "Promoção"}
                    price={
                      selected.length
                        ? Math.min(...selected.map((p) => p.price))
                        : undefined
                    }
                  />
                )}
                <p>
                  {d.perItem
                    ? "Defina o desconto de cada peça selecionada abaixo. "
                    : ""}
                  Se a peça já tiver desconto, vale o maior dos dois.
                </p>
                {!invalidDiscount && campaignText(previewEvent) && (
                  <b>Na divulgação · {campaignText(previewEvent)}</b>
                )}
              </section>
            </>
          )}
          <button
            type="button"
            className="pill"
            disabled={
              invalidDiscount || emptyCampaign || !d.start || !d.name.trim()
            }
            onClick={() => design(true)}
          >
            <Camera /> Criar story da campanha
          </button>
          {!drop && (
            <>
              <h3>Peças selecionadas ({selected.length})</h3>
              <p>
                Selecione pelo menos uma peça para criar o story ou salvar. Cada
                peça participa de uma campanha por vez. Selecionar transfere a
                peça para esta campanha.
              </p>
              {eligible.map((p) => (
                <div className="campaignPiece" key={p.id}>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={ids.includes(p.id)}
                      onChange={(e) =>
                        select(
                          e.target.checked
                            ? [...ids, p.id]
                            : ids.filter((x) => x !== p.id),
                        )
                      }
                    />
                    {p.name}{" "}
                    {p.event &&
                      p.event !== d.id &&
                      " • " + s.events.find((x) => x.id === p.event)?.name}
                  </label>
                  {ids.includes(p.id) && (
                    <div className="pieceOffer">
                      {d.perItem && (
                        <Discount
                          label={"Desconto de " + p.name}
                          price={p.price}
                          offer={offers[p.id]}
                          change={(o) => setOffers({ ...offers, [p.id]: o })}
                          required={d.type === "Promoção"}
                        />
                      )}
                      <span>
                        {money(p.price)} →{" "}
                        <b>
                          {money(
                            priceFor({ ...p, campaignOffer: offers[p.id] }, d)
                              .final,
                          )}
                        </b>
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </>
      )}
      {kind === "shop" && (
        <>
          {field("about", "Sobre a loja", "area")}
          <h3>Fotos da capa</h3>
          {[0, 1].map((i) => (
            <div key={i} className="line">
              <img
                alt=""
                src={d.covers[i] || (i ? "/ig10.webp" : "/ig0.webp")}
              />
              <label className="coverUpload">
                {i ? "Direita" : "Esquerda"}
                <span className="pill">
                  <Camera />
                  {uploading ? "Enviando…" : "Trocar foto"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  onChange={async (e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    upload(true);
                    try {
                      const a = [...d.covers];
                      a[i] = (await api("upload", file)).url;
                      put("covers", a);
                    } catch (err) {
                      notice(err.message);
                    } finally {
                      upload(false);
                    }
                  }}
                />
              </label>
              {d.covers[i] && (
                <button
                  type="button"
                  onClick={() =>
                    put(
                      "covers",
                      d.covers.map((x, j) => (i === j ? "" : x)),
                    )
                  }
                >
                  <X />
                </button>
              )}
            </div>
          ))}
        </>
      )}
      {kind === "bio" && (
        <>
          <p>
            Estes atalhos ficam na página que você compartilha no Instagram.
            Catálogo, campanhas ativas ou futuras, WhatsApp, Garimpo rápido e
            Instagram já aparecem na bio.
          </p>
          <a className="pill" target="_blank" href="/bio">
            Ver bio publicada <ArrowUpRight />
          </a>
          <h3>Links extras</h3>
          {!d.links.length && (
            <p className="hint">
              Nenhum link extra. Adicione, por exemplo, o perfil da sua loja na
              Shopee.
            </p>
          )}
          <Links links={d.links} set={(l) => put("links", l)} />
        </>
      )}
      {action && (
        <DropActions
          {...action}
          shop={s}
          close={() => setAction(null)}
          save={save}
          busy={busy}
          dirty={
            draftProducts !== s.products ||
            JSON.stringify(d) !== JSON.stringify(item)
          }
        />
      )}
      {studio && !emptyCampaign && (
        <Studio
          p={
            product
              ? current
              : {
                  ...d,
                  photos: [...new Set(selected.flatMap((p) => p.photos))],
                }
          }
          e={product ? campaign : previewEvent}
          close={() => design(false)}
        />
      )}
      {post && <Post p={current} close={() => caption(false)} />}
      <div className="row savebar">
        <button
          className="primary"
          disabled={busy || uploading || emptyCampaign || !!invalidDiscount}
        >
          {busy ? "Salvando…" : nested ? "Confirmar peça no drop" : "Salvar"}
        </button>
        {Array.isArray(s[kind]) && s[kind].some((x) => x.id === d.id) && (
          <button
            type="button"
            disabled={busy || uploading}
            onClick={() => submit(true)}
          >
            <Trash2 />{" "}
            {product
              ? "Excluir peça"
              : drop
                ? "Excluir drop"
                : "Excluir campanha"}
          </button>
        )}
      </div>
    </form>
  );
}
function DeliveryForm({ delivery, update, optionalDate = false }) {
  const d = delivery || { method: "home" };
  const post = d.method === "post";
  return (
    <section className="dispatch">
      <h3>Entrega da peça</h3>
      <div className="statuses">
        {[
          ["home", "Presencial"],
          ["post", "Online · Correios"],
        ].map(([value, text]) => (
          <label key={value}>
            <input
              type="radio"
              name="method"
              checked={d.method === value}
              onChange={() => update({ ...d, method: value })}
            />
            {text}
          </label>
        ))}
      </div>
      <label>
        Nome da cliente
        <input
          required
          maxLength={120}
          pattern=".*\S.*"
          value={d.customer || ""}
          onChange={(e) => update({ ...d, customer: e.target.value })}
        />
      </label>
      <label>
        Endereço completo da cliente
        <textarea
          required
          rows={3}
          maxLength={450}
          placeholder="Rua, número, complemento, bairro, cidade, UF e CEP"
          value={d.address || ""}
          onChange={(e) => update({ ...d, address: e.target.value })}
        />
      </label>
      <label>
        {post ? "Postagem nos Correios" : "Entrega na casa da cliente"}{" "}
        (Brasília)
        <input
          required={!optionalDate}
          type="datetime-local"
          value={localDate(d.at)}
          onChange={(e) => update({ ...d, at: parseDate(e.target.value) })}
        />
        {optionalDate && !d.at && (
          <span className="hint">
            Data a combinar. Os lembretes estão pausados.
          </span>
        )}
      </label>
    </section>
  );
}

function Alerts() {
  const [active, toggle] = state(false),
    [busy, wait] = state(false),
    [key, setKey] = state(),
    [error, fail] = state("");
  const supported =
    typeof window !== "undefined" &&
    "PushManager" in window &&
    "Notification" in window &&
    "serviceWorker" in navigator;
  effect(() => {
    if (!supported) return;
    navigator.serviceWorker.ready
      .then(async (reg) => {
        const sub = await reg.pushManager.getSubscription();
        const config = await api("push", sub?.toJSON() || {});
        setKey(config.publicKey);
        toggle(!!sub);
      })
      .catch((e) => fail(e.message));
  }, []);
  async function click() {
    wait(true);
    try {
      if (!active && (await Notification.requestPermission()) !== "granted")
        throw Error(
          "Permita as notificações da Cherry nos Ajustes do aparelho.",
        );
      const reg = await navigator.serviceWorker.ready;
      if (active) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await api("push", { endpoint: sub.endpoint, remove: true });
          await sub.unsubscribe();
        }
      } else {
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        });
        await api("push", sub.toJSON());
      }
      toggle(!active);
      fail("");
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="alerts" aria-busy={busy}>
      <div>
        <b>
          <Bell /> Lembretes de entrega
        </b>
        <small>
          No dia, às 8h ou mais cedo, e uma hora antes do compromisso.
        </small>
      </div>
      {supported ? (
        <button
          type="button"
          className="pill"
          disabled={!key || busy}
          onClick={click}
        >
          {active ? "Desativar avisos" : "Ativar avisos"}
        </button>
      ) : (
        <small>
          No iPhone, abra pelo ícone da Tela de Início com iOS 16.4 ou mais
          recente.
        </small>
      )}
      {error && <small role="alert">{error}</small>}
    </section>
  );
}

function CancelSaleDialog({ item, close, confirmSale, busy }) {
  const restored = cancelSale(item);
  const [links, setLinks] = state(
    restored.links.length ? restored.links : [{ label: "", url: "" }],
  );
  return (
    <Modal close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          confirmSale({ ...restored, links });
        }}
      >
        <h2>Cancelar venda?</h2>
        <p>
          <b>{item.name}</b> voltará ao catálogo como{" "}
          <b>{restored.reserved ? "reservada" : "disponível"}</b>.
        </p>
        {!item.beforeSale && (
          <p className="hint">
            Esta venda é antiga e o status anterior não foi registrado.
          </p>
        )}
        <p>
          A venda
          {Number.isFinite(item.received)
            ? " de " + money(item.received)
            : ""}{" "}
          sairá do financeiro. A entrega, os dados da cliente e os lembretes
          serão removidos.
        </p>
        {!restored.links.length && (
          <>
            <p>Adicione um anúncio para recolocar a peça no catálogo.</p>
            <Links fees links={links} set={setLinks} />
          </>
        )}
        <div className="row">
          <button
            type="button"
            className="pill"
            disabled={busy}
            onClick={close}
          >
            Manter venda
          </button>
          <button className="primary" disabled={busy || !links.length}>
            Confirmar cancelamento
          </button>
        </div>
      </form>
    </Modal>
  );
}
function Deliveries({ real, update, busy }) {
  const [status, filter] = state("Pendentes");
  const [editing, edit] = state(null);
  const [undo, remember] = state(null);
  const [cancelling, askCancel] = state(null);
  async function saveChange(p, next, message, restore = false) {
    if (await update(next, restore)) {
      askCancel(null);
      edit(null);
      remember(message ? { item: p, message } : null);
    }
  }
  function saveDelivery(p, delivery, message) {
    return saveChange(p, { ...p, delivery }, message);
  }
  function startEditing(item) {
    edit({ item, draft: item.delivery || { method: "home" } });
    scrollTo(0, 0);
  }
  function postpone(item) {
    if (
      confirm(
        "Adiar a entrega de “" +
          item.name +
          "”? Os dados da cliente ficam salvos. Os lembretes voltam quando você definir outra data.",
      )
    ) {
      saveDelivery(item, { ...item.delivery, at: null }, "Entrega adiada");
    }
  }
  const [now, tick] = state(Date.now);
  effect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const unscheduled = real.filter((p) => p.sold && !p.delivery);
  const items = real
    .filter((p) => p.sold && p.delivery)
    .sort((a, b) => a.delivery.at - b.delivery.at);
  const groups = {
    Pendentes: items.filter((p) => !p.delivery.done),
    Concluídas: items.filter((p) => p.delivery.done).reverse(),
  };
  const list = groups[status];
  const pending = status === "Pendentes";

  const confirmation = cancelling && (
    <CancelSaleDialog
      item={cancelling}
      busy={busy}
      close={() => askCancel(null)}
      confirmSale={(next) => saveChange(cancelling, next, "Venda cancelada")}
    />
  );
  if (editing) {
    const { item, draft } = editing;
    const action = !item.delivery
      ? "Agendar entrega"
      : item.delivery.at === null
        ? "Retomar entrega"
        : "Editar entrega";
    return (
      <>
        {confirmation}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveDelivery(
              item,
              draft,
              item.delivery?.at === draft.at
                ? "Entrega atualizada"
                : "Entrega agendada",
            );
          }}
        >
          <button type="button" onClick={() => edit(null)}>
            <ArrowLeft /> Voltar sem salvar
          </button>
          <h3>{action}</h3>
          <p>{item.name}</p>
          <DeliveryForm
            delivery={draft}
            update={(draft) => edit({ item, draft })}
          />
          <button disabled={busy} className="primary">
            Salvar entrega
          </button>
          {item.delivery && (
            <button
              type="button"
              className="pill"
              disabled={busy}
              onClick={() => askCancel(item)}
            >
              Cancelar venda
            </button>
          )}
        </form>
      </>
    );
  }
  return (
    <div className="agenda">
      {confirmation}
      <Alerts />
      {undo && (
        <div role="status" className="undoDelivery">
          <span>
            {undo.message} · {undo.item.name}
          </span>
          <button
            className="pill"
            disabled={busy}
            onClick={() => saveChange(undo.item, undo.item, null, true)}
          >
            Desfazer
          </button>
        </div>
      )}
      <div className="segments">
        {Object.entries(groups).map(([label, items]) => (
          <button
            key={label}
            aria-pressed={status === label}
            onClick={() => filter(label)}
          >
            {label} · {items.length}
          </button>
        ))}
      </div>
      {!list.length && (
        <p>
          {pending
            ? "Tudo em dia! Ao marcar uma peça como vendida, agende a entrega."
            : "As entregas concluídas aparecem aqui."}
        </p>
      )}
      {list.map((p) => {
        const d = p.delivery,
          post = d.method === "post";
        const day = localDate(d.at).slice(0, 10);
        const when =
          day === localDate(now).slice(0, 10)
            ? "Hoje"
            : day === localDate(now + 86400000).slice(0, 10)
              ? "Amanhã"
              : day.split("-").reverse().join("/");
        return (
          <article key={p.id}>
            <header>
              <b>
                {d.at === null ? (
                  "A combinar"
                ) : (
                  <>
                    {pending && d.at < now ? "Em atraso · " : ""}
                    {when} às {localDate(d.at).slice(11)}
                  </>
                )}
              </b>
              <small>{post ? "Correios" : "Presencial"}</small>
            </header>
            <div className="parcel">
              <img src={p.photos[0]} alt="" />
              <div>
                <strong>{d.customer}</strong>
                <small>{p.name}</small>
                <span>{d.address}</span>
              </div>
            </div>
            <div className="actions">
              {pending && (
                <>
                  {d.at !== null && (
                    <>
                      <button disabled={busy} onClick={() => startEditing(p)}>
                        Editar entrega
                      </button>
                      <button disabled={busy} onClick={() => postpone(p)}>
                        Adiar entrega
                      </button>
                    </>
                  )}
                  <button disabled={busy} onClick={() => askCancel(p)}>
                    Cancelar venda
                  </button>
                  {post ? (
                    <button onClick={() => copy(d.address)}>
                      <Copy /> Copiar endereço
                    </button>
                  ) : (
                    <a
                      href={
                        "https://www.google.com/maps/dir/?api=1&destination=" +
                        encodeURIComponent(d.address)
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MapPin /> Ver rota
                    </a>
                  )}
                </>
              )}
              {d.at === null ? (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => startEditing(p)}
                >
                  <CalendarDays /> Retomar entrega
                </button>
              ) : (
                <button
                  className="pill"
                  disabled={busy}
                  onClick={() =>
                    saveDelivery(
                      p,
                      { ...d, done: pending },
                      pending
                        ? post
                          ? "Postagem concluída"
                          : "Entrega concluída"
                        : "Entrega restaurada",
                    )
                  }
                >
                  {!pending
                    ? "Desfazer conclusão"
                    : post
                      ? "Marcar como postada"
                      : "Marcar como entregue"}
                </button>
              )}
            </div>
          </article>
        );
      })}
      {pending && unscheduled.length > 0 && (
        <details className="unscheduled">
          <summary>Agendar entrega de uma venda anterior</summary>
          {unscheduled.map((item) => (
            <button
              disabled={busy}
              key={item.id}
              onClick={() => startEditing(item)}
            >
              <img src={thumb(item.photos[0])} alt="" />
              <span>
                {item.name}
                {item.soldAt && <small>{date(item.soldAt)}</small>}
              </span>
              <CalendarDays />
            </button>
          ))}
        </details>
      )}
    </div>
  );
}

function Admin({ initialTab = "" }) {
  const [visible, reveal] = state(false),
    [status, selectStatus] = state("Todas"),
    [offline, disconnected] = state(false);
  effect(() => {
    disconnected(!navigator.onLine);
    const refresh = () => disconnected(!navigator.onLine);
    window.addEventListener("offline", refresh);
    window.addEventListener("online", refresh);
    return () => {
      window.removeEventListener("offline", refresh);
      window.removeEventListener("online", refresh);
    };
  }, []);
  const [period, applyPeriod] = state(emptyRange);
  const tabs = [Shirt, CalendarDays, Wallet, Truck, ShopIcon];
  const [s, set] = state(),
    [edit, change] = state(),
    [tab, go] = state(initialTab === "entregas" ? "Entregas" : "Peças"),
    [letter, show] = state(false),
    [busy, wait] = state(false),
    [q, search] = state("");
  useIsoLayoutEffect(() => {
    if (location.search.includes("tab=entregas")) go("Entregas");
  }, []);
  usePageBusy(s === undefined || busy);
  const hits = useSearch(tab === "Peças" ? q : "", s?.version, true);
  effect(() => {
    api("admin")
      .then(set)
      .catch(() => set(null));
  }, []);
  async function run(path, data) {
    wait(true);
    try {
      const v = await api(path, data);
      const warning = v.pushWarning;
      delete v.pushWarning;
      set(path === "logout" ? null : v);
      change(null);
      if (path === "save") {
        notice(
          warning
            ? "Venda salva. Abra Entregas para reativar os avisos."
            : "Salvo ♡",
        );
        scrollTo(0, 0);
      }
      if (path === "login" && !localStorage.opened) show(true);
      return true;
    } catch (e) {
      notice(e.message);
    } finally {
      wait(false);
    }
  }
  const real = s?.products.filter((p) => !p.demo) || [];
  const event = tab === "Campanhas",
    kind = event ? "events" : "products";
  function start(item) {
    if (
      tab === "Financeiro" &&
      item.archived &&
      !Number.isFinite(item.received)
    )
      item = { ...item, archived: false, cost: "", received: "", channel: "" };
    change({ item, kind });
    scrollTo(0, 0);
  }
  return (
    <div className={"admin " + (!s ? "auth" : "")}>
      {offline && (
        <div className="offline">Sem conexão. Reconecte antes de salvar.</div>
      )}
      <div className="bar wrap">
        <Logo />
        {s && (
          <div className="row">
            <button aria-label="Cartinha" onClick={() => show(true)}>
              <Mail />
            </button>
            <button onClick={() => run("logout", {})}>Sair</button>
          </div>
        )}
      </div>
      <main className="narrow wrap">
        {s === null ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run("login", { password: e.target.password.value });
            }}
          >
            <img className="avatar" src="/cherry.svg" alt="Cherry Closet" />
            <h2>Meu painel</h2>
            <label htmlFor="pass">Senha</label>
            <div className="pass">
              <input
                id="pass"
                required
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
              />
              <button
                type="button"
                aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                onClick={() => reveal(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
            <button className="primary" disabled={busy}>
              {busy ? "Entrando…" : "Entrar"}
            </button>
            <Install />
          </form>
        ) : (
          s && (
            <>
              {edit?.kind === "categories" ? (
                <Categories
                  s={s}
                  save={(v) => run("save", v)}
                  back={() => change(null)}
                  busy={busy}
                />
              ) : edit ? (
                <Editor
                  {...edit}
                  s={s}
                  busy={busy}
                  save={(data) => run("save", data)}
                  back={() => change(null)}
                />
              ) : (
                <>
                  <h2>{tab === "Peças" ? "Meu closet" : tab}</h2>
                  <div className="tabs">
                    {[
                      "Peças",
                      "Campanhas",
                      "Financeiro",
                      "Entregas",
                      "Loja e bio",
                    ].map((t, i) => (
                      <button
                        aria-pressed={tab === t}
                        className={tab === t ? "active" : ""}
                        key={t}
                        onClick={() => {
                          go(t);
                          scrollTo(0, 0);
                          search("");
                        }}
                      >
                        {React.createElement(tabs[i])}
                        {t}
                      </button>
                    ))}
                  </div>
                  {tab === "Entregas" ? (
                    <Deliveries
                      real={real}
                      busy={busy}
                      update={(next, restore) =>
                        run("save", {
                          ...s,
                          restoreSaleId: restore ? next.id : undefined,
                          products: s.products.map((p) =>
                            p.id === next.id ? next : p,
                          ),
                        })
                      }
                    />
                  ) : tab === "Financeiro" ? (
                    <Finance
                      real={real}
                      edit={start}
                      period={period}
                      apply={applyPeriod}
                    />
                  ) : tab === "Loja e bio" ? (
                    <>
                      <div className="bioActions">
                        <img src="/cherry.svg" alt="" />
                        <b>@icherrycloset</b>
                        <a href="/bio" target="_blank">
                          Ver bio publicada <ArrowUpRight />
                        </a>
                        <button onClick={() => copy(location.origin + "/bio")}>
                          <Copy /> Copiar link
                        </button>
                      </div>
                      {[
                        [
                          "shop",
                          "Perfil e capa",
                          "Texto da loja e fotos da vitrine",
                          { about: s.about, covers: s.covers },
                        ],
                        [
                          "bio",
                          "Links da bio",
                          "Lojas, redes sociais e contatos",
                          { links: s.links },
                        ],
                        [
                          "categories",
                          "Categorias",
                          "Organize os tipos de peça",
                          {},
                        ],
                      ].map(([kind, title, hint, item]) => (
                        <button
                          key={kind}
                          className="settings"
                          onClick={() => {
                            change({ kind, item });
                            scrollTo(0, 0);
                          }}
                        >
                          <span>
                            <b>{title}</b>
                            {hint}
                          </span>
                          <ChevronRight />
                        </button>
                      ))}
                      <Install />
                    </>
                  ) : (
                    <>
                      <button
                        className="primary"
                        onClick={() =>
                          start(
                            event
                              ? {
                                  id: crypto.randomUUID(),
                                  name: "",
                                  type: "Drop",
                                  start:
                                    Math.floor(Date.now() / 60000) * 60000 +
                                    86400000,
                                  discount: 0,
                                }
                              : newPiece(s),
                          )
                        }
                      >
                        <Plus /> {event ? "Nova campanha" : "Nova peça"}
                      </button>
                      {!event && (
                        <div className="segments">
                          {[
                            "Todas",
                            "Disponíveis",
                            "Reservadas",
                            "Vendidas",
                          ].map((t) => (
                            <button
                              key={t}
                              aria-pressed={status === t}
                              onClick={() => selectStatus(t)}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      )}
                      <input
                        type="search"
                        placeholder="Buscar por nome"
                        value={q}
                        onChange={(e) => search(e.target.value)}
                      />
                      {(event
                        ? s.events
                        : real.filter(
                            (p) =>
                              status === "Todas" ||
                              status ===
                                (p.sold
                                  ? "Vendidas"
                                  : p.reserved
                                    ? "Reservadas"
                                    : "Disponíveis"),
                          )
                      )
                        .filter((x) =>
                          event
                            ? clean(x.name).includes(clean(q))
                            : !hits || hits.includes(x.id),
                        )
                        .map((x) => (
                          <div className="line record" key={x.id}>
                            {!event && (
                              <img
                                loading="lazy"
                                src={thumb(x.photos[0])}
                                alt=""
                              />
                            )}
                            <button onClick={() => start(x)}>
                              <b>{x.name}</b>
                              <br />
                              {event
                                ? x.type +
                                  " • " +
                                  phase(x) +
                                  " • " +
                                  date(x.start)
                                : x.sold
                                  ? "Vendida"
                                  : x.reserved
                                    ? "Reservada"
                                    : display(x, s.events).hidden
                                      ? "Agendada"
                                      : money(display(x, s.events).final)}
                            </button>
                            <button
                              aria-label={"Copiar link de " + x.name}
                              onClick={() =>
                                copy(
                                  location.origin +
                                    (event ? "/evento/" : "/peca/") +
                                    x.id,
                                )
                              }
                            >
                              <Copy />
                            </button>
                            <button onClick={() => start(x)}>Editar</button>
                          </div>
                        ))}
                      <p className="none">
                        {event
                          ? "Nenhuma campanha encontrada."
                          : "Nenhuma peça encontrada."}
                      </p>
                    </>
                  )}
                </>
              )}
              {letter && (
                <Modal
                  close={() => {
                    show(false);
                    localStorage.opened = "1";
                  }}
                >
                  <div className="letter">
                    <Mail />
                    <h2>Para a dona do closet mais lindo do mundo</h2>
                    <p>{s.letter}</p>
                  </div>
                </Modal>
              )}
            </>
          )
        )}
      </main>
    </div>
  );
}
