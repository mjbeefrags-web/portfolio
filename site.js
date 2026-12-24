// Order trace. It mirrors the rules in CREW's real checkout; it does not call the shop.
const trace = document.querySelector(".trace");
if (trace) {
  const T = {
    once: { end: "Order placed. Stock went from 3 to 2.", s: [
      ["Browser", "Sends the cart with a one-time key"], ["Edge proxy", "Passes it on, so the login cookie stays first-party"],
      ["API", "Checks the key. It has not seen it before"], ["Database", "Locks the hoodie's stock row and reads the price itself"],
      ["Database", "Saves order, stock and payment together, or not at all"]] },
    twice: { end: "Still one order. Stock stays at 2.", s: [
      ["Browser", "The connection dropped, so it sends the same order again"], ["Edge proxy", "Passes it on as before"],
      ["API", "Checks the key. This one already has an order"], ["Database", "Finds the saved order and changes nothing"],
      ["Browser", "Gets the first order back. The shopper has one order, not two"]] },
    race: { end: "One order. One clear “not enough stock” message.", stop: 4, s: [
      ["Two browsers", "Both send an order for the last hoodie"], ["Database", "Locks the stock row for the first order. The second waits"],
      ["Database", "First order is saved. Stock is now 0"], ["Database", "Second order gets the lock and sees 0 left"],
      ["API", "Refuses the second order and saves nothing for it"]] },
  };
  const list = trace.querySelector(".steps"), out = trace.querySelector("output"), run = trace.querySelector("button");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let timer = 0;
  const draw = () => {
    clearTimeout(timer);
    const t = T[trace.querySelector("input:checked").value];
    list.replaceChildren(...t.s.map(([a, b]) => { const li = document.createElement("li"), s = document.createElement("b"), d = document.createElement("span"); s.textContent = a; d.textContent = b; li.append(s, d); return li; }));
    out.textContent = "";
    return t;
  };
  const play = () => {
    const t = draw(); let i = 0;
    const step = () => {
      const li = list.children[i];
      if (!li) { out.textContent = t.end; return; }
      li.classList.add("on"); if (t.stop === i) li.classList.add("stop");
      i++; calm.matches ? step() : (timer = setTimeout(step, 520));
    };
    step();
  };
  trace.addEventListener("change", play); run.addEventListener("click", play); play();
}
const AR = document.documentElement.lang === "ar";
const form = document.querySelector("#brief");
if (form) {
  const done = document.querySelector("#done"), acts = document.querySelector("#acts"), status = document.querySelector("#status");
  // Each answer lights its star in the sky behind the form.
  const light = (el, on) => el.closest("[data-star]")?.classList.toggle("lit", on);
  for (const type of ["input", "change"]) form.addEventListener(type, (e) => light(e.target, !!e.target.value.trim()));
  form.addEventListener("submit", (e) => {
    e.preventDefault(); let first;
    for (const el of form.querySelectorAll("[required]")) {
      const bad = !el.value.trim() || !el.checkValidity(), msg = document.getElementById(el.id + "-e");
      el.setAttribute("aria-invalid", bad); msg.hidden = !bad; if (bad) first ??= el;
    }
    if (first) { first.focus(); return; }
    const f = new FormData(form);
    const text = `Name: ${f.get("name")}\nReply to: ${f.get("reply")}\nProject type: ${f.get("type")}\nBudget: ${f.get("budget")}\n\n${f.get("about")}`;
    done.textContent = text; done.hidden = acts.hidden = false;
    const to = form.dataset.to, mail = document.querySelector("#mail");
    mail.hidden = !to;
    if (to) mail.href = `mailto:${to}?subject=${encodeURIComponent("Project: " + f.get("type"))}&body=${encodeURIComponent(text)}`;
    status.textContent = to ? AR ? "رسالتك جاهزة. افتحها في تطبيق البريد لإرسالها." : "Your message is ready. Open it in your email app to send it." : AR ? "رسالتك جاهزة. انسخها، ثم أرسلها لي على LinkedIn أو على المنصة التي وجدتني عليها." : "Your message is ready. Copy it, then send it to me on LinkedIn or on the platform where you found me.";
    for (const el of form.elements) if (el.name) light(el, true);
    document.dispatchEvent(new Event("message-ready"));
    (to ? mail : document.querySelector("#copy")).focus();
  });
  document.querySelector("#copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(done.textContent); status.textContent = AR ? "تم النسخ." : "Copied."; }
    catch { getSelection().selectAllChildren(done); status.textContent = AR ? "اضغط Ctrl+C لنسخ النص المحدد." : "Press Ctrl+C to copy the selected text."; }
  });
}
