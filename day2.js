/* 둘째 날(5~8차시) 활동 화면. 질문과 요청 예시는 acts.js에 있어요. */
(function () {
  const { DB, esc, $, toast, copy, play, acts } = VP, A = ACTS;
  const today = (t) => !!t && new Date(t).toDateString() === new Date().toDateString();
  const has = (v) => String(v || '').trim();

  // 점수 순위. 점수가 같으면 같은 등수
  function ranks(data, who) {
    const s = Object.entries((data.cup || {})[who] || {}).filter(([c]) => (data.players || {})[c]).sort((a, b) => b[1] - a[1]);
    return s.map(([c, v]) => ({ c, v, r: s.findIndex((y) => y[1] === v) + 1 }));
  }
  function awards(data, who, nameOf) {
    const top = ranks(data, who), n = {}; Object.entries(data.vote || {}).forEach(([c, o]) => { if ((data.players || {})[c] && (data.gmeta || {})[o]) n[o] = (n[o] || 0) + 1; });
    const m = Math.max(0, ...Object.values(n)), best = Object.keys(n).filter((o) => n[o] === m);
    const box = (icon, t, names, sub, cls) => `<div class="card center award ${cls}"><div class="ic">${icon}</div><b>${t}</b><h2>${names.map(esc).join(', ') || '-'}</h2><p>${esc(sub)}</p></div>`;
    return `<div class="g3">${[['🥇', '점수왕 1등'], ['🥈', '점수왕 2등'], ['🥉', '점수왕 3등']].map(([i, t], k) => { const w = top.filter((x) => x.r === k + 1); return box(i, t, w.map((x) => nameOf(x.c)), w.length ? w[0].v + '점' : '', 'w' + k); }).join('')}</div><div style="margin-top:20px">${box('💖', '인기상', best.map((o) => `${data.gmeta[o].title} (${nameOf(o)})`), m ? m + '표' : '', 'fav')}</div>`;
  }
  const rankRows = (rows, nameOf, del) => rows.map((x) => `<div class="rank"><span class="disp center">${x.r}</span><span>${esc(nameOf(x.c))}</span><span class="disp">${x.v}점${del ? `<button class="x" data-do="ds" data-id="${esc(x.c)}" aria-label="점수 지우기">×</button>` : ''}</span></div>`).join('');

  /* ---------- 발표자료 3장과 대본 (학생, 선생님 화면이 함께 씀) ---------- */
  const okImg = (u) => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u || '') ? u : '';
  const cut = (v) => has(v).replace(/[.!?~\s]+$/, '');
  const bat = (w) => { const c = has(w).replace(/[^가-힣A-Za-z0-9]+$/, '').slice(-1), n = c.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? n % 28 > 0 : null; }; // 받침이 있나 (한글이 아니면 null)
  const josa = (w, y, n) => { const b = bat(w); return b === null ? `${y}(${n})` : b ? y : n; };
  // 대본 여섯 줄: [이름표, 초록 줄인지, 문장]. 빈칸은 밑줄로
  function script(t, title, nick) {
    const b = (v, d) => cut(v) ? `<b class="bl">${esc(cut(v))}</b>` : `<b class="bl no">${d}</b>`, k = cut(t.key);
    return [
      ['인사', 0, `안녕하세요, '${b(title, '게임 이름')}'${title ? josa(title, '을', '를') : '을'} 만든 ${b(nick, '닉네임')}입니다.`],
      ['문제', 0, `체육 시간에 이런 점이 불편했어요. ${b(t.problem, '불편했던 점')}.`],
      ['게임', 1, `그래서 이런 게임을 만들었어요. ${b(t.goal, '하는 일')}!`],
      ['시연', 1, `직접 보여 드릴게요. 조작은 ${b(k, '조작키')}${k && bat(k) === false ? '예요' : '이에요'}. ${cut(t.react) ? `성공하면 이렇게 돼요. ${b(t.react)}!` : ''}`],
      ['비법', 1, `AI에게 "${b(t.ask, '부탁한 말')}"라고 한 게 제일 효과 있었어요.`],
      ['마무리', 0, cut(t.best) ? `제 최고 기록은 ${b(t.best)}! 깨 보세요!` : '제 게임, 꼭 한번 해 보세요!'],
    ];
  }
  const scriptHTML = (t, title, nick) => script(t, title, nick).filter((l) => !t.short || l[1]).map(([n, g, s]) => `<div class="sline ${g ? 'g' : ''}"><span class="ticket">${n}</span><span>${s}</span></div>`).join('');
  // n번째 장. img: { a: 1장 그림, b: 2장 그림 }
  function slide(n, t, title, img) {
    const e = (v, d) => has(v) ? esc(v) : `<span class="muted">${d}</span>`, pic = okImg(n === 0 ? img.a : n === 1 ? img.b : '');
    const text = [`<p class="big">${e(t.problem, '불편했던 점')}</p>`, `<p class="big">${e(t.goal, '하는 일')}</p><p class="sub">🎮 ${e(t.key, '조작 방법')}</p>`, `<p class="sub">제일 잘 통한 부탁</p><p class="big">${has(t.ask) ? `"${esc(t.ask)}"` : e('', 'AI에게 부탁한 말')}</p>${has(t.fix) ? `<p class="sub">고친 고장: ${esc(t.fix)}</p>` : ''}`][n];
    return `<div class="tslide s${n}"><div class="row"><span class="num">${n + 1}</span><span class="ticket">${A.DECK[n][0]}</span><span class="grow"></span><b class="small">${esc(title || '')}</b></div><h2>${A.DECK[n][1]}</h2><div class="tbody ${pic ? 'pic' : ''}"><div>${text}</div>${pic ? `<img src="${pic}" alt="${n ? '게임 화면' : '불편했던 장면'}">` : ''}</div></div>`;
  }
  const example = () => `<div class="g2"><div class="exbox"><b>발표 예시 · 약 1분</b>${A.TALKEX.map((l) => `<p>${esc(l)}</p>`).join('')}</div><div>${A.TIPS.map((l, i) => `<div class="tip"><span class="num n${i}">${i + 1}</span><b>${l}</b></div>`).join('')}</div></div>`;

  /* ================= 학생 화면 ================= */
  function student(x) {
    const { P, prog, saveD, savePlan, runner, openPl, closePl, fbForm, fbActs, friends, gcard, nameOf } = x;
    const st = (k, d) => (x.D.d2[k] = x.D.d2[k] || d);
    const count = (k, l) => l.filter((_, i) => st(k, {})['c' + i]).length;
    const checks = (k, l) => l.map((t, i) => `<label class="switch"><input type="checkbox" data-ck="${i}" ${st(k, {})['c' + i] ? 'checked' : ''}>${t}</label>`).join('');
    const onCheck = (r, k, l, after) => r.querySelectorAll('[data-ck]').forEach((c) => { c.onchange = () => { st(k, {})['c' + c.dataset.ck] = c.checked; saveD(); const n = count(k, l); prog({ [k]: n }); after(n); }; });
    const sub = (t) => { const d = document.createElement('h2'); d.style.margin = '30px 0 0'; d.textContent = t; return d; };

    // 요청을 하나 골라 보내고, 성공하면 다음 것으로
    const maker = (act) => (r) => {
      const s = st(act, { t: '', id: '', ok: [] });
      r.innerHTML = `<div class="g2"><div class="card"><h2 style="margin-bottom:12px">1. 하나 고르기</h2><div class="stack" id="sg"></div></div><div class="card"><h2>2. AI에게 보내기</h2><p class="muted small" style="margin:4px 0 10px">내 게임에 맞게 고쳐 써도 돼요.</p><textarea class="input" id="rq" rows="4" aria-label="AI에게 할 요청" placeholder="하나 고르거나 직접 써 보세요">${esc(s.t)}</textarea><div class="row" style="margin-top:12px"><button class="btn pri" data-do="cp">복사하기</button><button class="btn" data-do="cpc">내 코드까지 복사</button></div><p class="muted small" style="margin:10px 0 16px">AI와 새 대화를 시작했다면 [내 코드까지 복사]를 눌러요.</p><button class="btn green full" data-do="ok">바뀐 걸 확인했어요!</button><p class="center" style="margin-top:10px"><b id="cnt"></b></p></div></div>`;
      const d = () => {
        $('#sg').innerHTML = A.D2[act](x.D.plan).map((t) => `<button class="opt" data-do="pick" aria-pressed="${s.id === t}">${s.ok.includes(t) ? '✔ ' : ''}<span>${esc(t)}</span></button>`).join('');
        $('#cnt').textContent = s.ok.length ? `지금까지 ${s.ok.length}개 성공!` : '';
      }; d();
      $('#rq').oninput = (e) => { s.t = e.target.value; saveD(); };
      const send = (code) => {
        const t = has(s.t); if (!t) return toast('요청을 하나 고르거나 써 주세요.');
        if (code && !has(x.D.code)) return toast('게임 실행기에 코드가 없어요.');
        copy(t + '\n' + A.FIX.trim() + (code ? '\n\n지금 내 게임 코드:\n' + clean(x.D.code) : ''));
      };
      acts(r, {
        pick(b) { s.id = s.t = $('span', b).textContent; $('#rq').value = s.t; saveD(); d(); }, cp: () => send(false), cpc: () => send(true),
        ok() { const t = has(s.t); if (!t) return toast('먼저 요청을 하나 골라 주세요.'); const id = s.id || t; if (!s.ok.includes(id)) s.ok.push(id); s.t = s.id = ''; $('#rq').value = ''; saveD(); d(); prog({ [act]: s.ok.length }); toast('좋아요! [버전 저장]을 누르고 다음 것을 골라요.'); },
      });
      return runner(r);
    };

    // 친구 게임을 고르고 반응을 남기는 화면
    function gallery(r, o) {
      let f = null; const fa = fbActs(() => f);
      r.innerHTML = `<div id="pl"></div><h2 style="margin:6px 0 14px">${o.pick}</h2><div class="gal" id="gl"></div><div class="card" style="margin-top:26px"><h2 style="margin-bottom:12px">${o.my}</h2><div id="my"></div></div>`;
      acts(r, { ...fa, ...o.acts, shut: closePl, async go(b) { const own = b.dataset.id, g = fbForm(o.path, own, o.names, o.hint); if (await openPl(own, `<h2>${o.ask}</h2>${g.html}`)) { f = g; fa.open(g); } } });
      return () => {
        const all = x.data[o.path] || {}, g = friends().map(([c, m]) => ({ c, m, n: Object.keys(all[c] || {}).length, me: (all[c] || {})[x.cid] })).sort((a, b) => !!a.me - !!b.me || a.n - b.n);
        $('#gl').innerHTML = g.map((y) => gcard(y.c, y.m, (y.me ? '✔ 남겼어요' : '▶ 해보기') + (today(y.m.at) ? ' · 오늘 냄' : ''))).join('') || '<p class="muted">아직 제출한 친구가 없어요.</p>';
        $('#my').innerHTML = o.mine(all[x.cid]);
      };
    }

    async function load(box, own) { // 대결 게임을 상자에 띄우기
      const c = await DB.get(P('games/' + own)); if (!box.isConnected) return;
      if (c) play(box, String(c), false); else box.innerHTML = '<p class="muted">게임을 불러오지 못했어요.</p>';
    }

    return {
      refine(r) { // 내가 쓴 기획서를 한 장으로 보여 주고 그 자리에서 고침
        const D = x.D, must = ['goal', 'r1', 'r2'], mineN = A.filled(D.plan);
        const others = mineN > 2 ? [] : Object.entries(x.data.plan || {}).filter(([c, p]) => c !== x.cid && A.filled(p) > 2);
        const field = ([k, l, h]) => `<div class="prow" data-row="${k}"><label for="pf_${k}">${l}</label><div>${k === 'ctrl' ? `<select class="input" id="pf_ctrl" data-k="ctrl"><option value="">고르기</option>${[...new Set([...A.CTRL, D.plan.ctrl].filter(Boolean))].map((c) => `<option ${D.plan.ctrl === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>` : `<textarea class="input" id="pf_${k}" data-k="${k}" rows="1" maxlength="60" placeholder="${h || '여기에 써요'}">${esc(D.plan[k] || '')}</textarea>`}</div></div>`;
        r.innerHTML = `${others.length ? `<div class="card" style="margin-bottom:22px"><h2>전에 쓴 기획서가 있나요?</h2><p class="muted" style="margin:4px 0 14px">내가 쓴 기획서를 누르면 여기로 불러와요. 없으면 아래에 새로 써도 돼요.</p><div class="chips">${others.map(([c, p]) => `<button class="btn" data-do="take" data-id="${esc(c)}">${esc(p.name || '이름 없는 게임')} <span class="muted small">${esc(nameOf(c))}</span></button>`).join('')}</div></div>` : ''}
          <div class="psheet"><div class="card"><div class="row"><h2 class="grow">내 기획서</h2><b class="small" id="pn"></b></div><p class="muted" style="margin:2px 0 12px">고치고 싶은 칸을 눌러 바로 바꿔요. 쓰는 대로 저장돼요.</p>${A.PLAN.map(field).join('')}<p class="center" style="margin-top:14px"><b id="sv">${mineN ? '✔ 전에 쓴 내용을 불러왔어요' : ''}</b></p></div>
          <div class="stack"><div class="card"><h2>짝에게 읽어 주고 확인해요</h2>${checks('refine', A.CHK5)}<p class="muted small">짝이 못 알아들으면 기획서를 더 쉽게 고쳐 써요.</p></div><div class="card"><h2 style="margin-bottom:10px">화면 그림</h2>${x.PAD}</div><div class="card"><h2>AI에게 할 첫 요청</h2><div class="prompt" id="pr"></div><div class="row"><button class="btn" data-do="cp">복사하기</button><button class="btn green" data-do="pdf">PDF로 받기</button></div></div></div></div>`;
        const size = (t) => { if (t.tagName !== 'TEXTAREA') return; t.style.height = 'auto'; t.style.height = t.scrollHeight + t.offsetHeight - t.clientHeight + 'px'; };
        const sizeAll = () => r.querySelectorAll('textarea[data-k]').forEach(size);
        const d = () => {
          $('#pr').textContent = A.planPrompt(D.plan); $('#pn').textContent = `${A.filled(D.plan)}/${A.PLAN.length}칸`;
          r.querySelectorAll('[data-row]').forEach((w) => w.classList.toggle('need', must.includes(w.dataset.row) && !has(D.plan[w.dataset.row])));
        };
        r.querySelectorAll('[data-k]').forEach((t) => {
          t.oninput = () => { if (/\n/.test(t.value)) t.value = t.value.replace(/\s*\n\s*/g, ' '); D.plan[t.dataset.k] = t.value; size(t); d(); $('#sv').textContent = '저장하는 중…'; savePlan(); };
          t.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) e.preventDefault(); };
        });
        d(); sizeAll(); if (document.fonts) document.fonts.ready.then(sizeAll);
        const ro = new ResizeObserver(() => { if (r.isConnected) sizeAll(); else ro.disconnect(); }); ro.observe(r.querySelector('.psheet > .card'));
        const clr = x.drawPad(); onCheck(r, 'refine', A.CHK5, (n) => { if (n === A.CHK5.length) toast('기획서 준비 완료!'); });
        acts(r, {
          clr, pdf: x.myPDF, cp: () => copy(A.planPrompt(D.plan)),
          async take(b) {
            const id = b.dataset.id, p = (x.data.plan || {})[id], me = x.cid; if (!p) return;
            if (!confirm(`"${p.name || '이름 없는 게임'}" (${nameOf(id)})이 내가 쓴 기획서가 맞나요?\n\n맞으면 [확인]을 눌러 불러와요. 친구 기획서는 고르지 마세요.`)) return;
            b.disabled = true; let img = ''; try { img = await DB.get(P('pimg/' + id)); } catch (e) { b.disabled = false; return toast('불러오지 못했어요. 다시 눌러 주세요.'); }
            if (!r.isConnected || me !== x.cid) return;
            D.plan = { ...p }; D.img = img || ''; savePlan(true); x.V.refine(r); toast('기획서를 불러왔어요!');
          },
        });
      },
      build(r) {
        const D = x.D, by = Object.fromEntries(A.PLAN.map((y) => [y[0], y])), need = ['goal', 'hero', 'r1', 'r2'].filter((k) => !has(D.plan[k]));
        r.innerHTML = `<div class="card">${need.length ? `<h2>빈칸을 먼저 채워요</h2><div class="g2" style="margin-bottom:22px;gap:0 18px">${need.map((k) => `<label class="lbl">${by[k][1]}<input class="input" data-k="${k}" maxlength="60" placeholder="${by[k][2] || '예: 떨어지는 공을 피하기'}"></label>`).join('')}</div>` : ''}<h2>AI에게 할 첫 요청</h2><div class="prompt" id="pr"></div><button class="btn pri" data-do="cp">복사하기</button><p class="muted small" style="margin-top:12px">AI에서 <b>새 대화</b>를 열고 붙여넣어요. 받은 답은 통째로 아래 실행기에 붙여넣어요.</p></div>`;
        const d = () => { $('#pr').textContent = A.planPrompt(D.plan); }; d();
        r.querySelectorAll('[data-k]').forEach((i) => { i.oninput = () => { D.plan[i.dataset.k] = i.value; d(); savePlan(); }; });
        const g = (x.data.gmeta || {})[x.cid]; if (has(D.plan.name) && (!D.title || (g && !today(g.at) && D.title === g.title))) { D.title = has(D.plan.name).slice(0, 20); saveD(); } // 첫날 제목 대신 기획서 이름
        acts(r, { cp() { if (!has(D.plan.goal)) return toast('게임에서 하는 일을 먼저 써 주세요.'); copy(A.planPrompt(D.plan)); prog({ build: true }); } }); return runner(r);
      },
      deco: maker('deco'), score: maker('score'), react: maker('react'),
      tryout: (r) => gallery(r, { path: 'stars2', names: A.STARS, ask: '어땠나요?', pick: '친구 게임 고르기', my: '내 게임이 받은 반응', mine: (v) => x.drawFb(v, A.STARS) }),
      bugs(r) {
        const g = document.createElement('div'); r.append(g);
        const note = (b) => ((x.data.bugs || {})[x.cid] || {})[b.dataset.id];
        const up = gallery(g, {
          path: 'bugs', names: A.BUGS, hint: '언제 그랬나요? (예: 공을 두 번 눌렀을 때)', ask: '고장 난 곳이 있나요?', pick: '1. 짝의 게임을 눌러 해 보기', my: '2. 내 게임이 받은 쪽지',
          mine: (v) => Object.entries(v || {}).map(([c, y]) => `<div class="cm"><span class="grow"><b>${y.ok ? '✔ 고침 · ' : ''}${esc(A.BUGS[y.k] || '')}</b> ${esc(y.t || '')} <span class="muted small">${esc(nameOf(c))}</span></span>${y.k ? `<button class="btn sm" data-do="say" data-id="${esc(c)}">AI에게 할 말 복사</button><button class="btn sm ${y.ok ? '' : 'green'}" data-do="fixed" data-id="${esc(c)}">${y.ok ? '아직이에요' : '고쳤어요'}</button>` : ''}</div>`).join('') || '<p class="muted">아직 없어요. 내 게임을 제출하면 친구가 해 보고 알려줘요.</p>',
          acts: {
            say(b) { const y = note(b); if (y) copy(`친구가 내 게임을 해 보고 이런 점을 알려줬어: ${A.BUGS[y.k] || ''}${y.t ? `. ${y.t}` : ''}\n원인을 찾아서 고쳐줘.${A.FIX}`); },
            fixed(b) { const y = note(b); if (y) DB.set(P(`bugs/${x.cid}/${b.dataset.id}/ok`), y.ok ? null : true); },
          },
        });
        r.append(sub('3. 내 게임 고치기')); const ur = runner(r);
        return () => { up(); ur(); };
      },
      final(r) {
        r.innerHTML = `<div class="card"><h2>1. 마지막 확인</h2>${checks('final', A.CHK8)}<p><b id="fc"></b></p></div>`;
        r.append(sub('2. 실행해 보고 제출하기'));
        const fc = (n) => { $('#fc').textContent = n === A.CHK8.length ? '모두 확인 완료!' : `${n}/${A.CHK8.length} 확인`; }; fc(count('final', A.CHK8)); onCheck(r, 'final', A.CHK8, fc);
        acts(r, {}); return runner(r);
      },
      talk(r) { // 발표자료 3장 + 대본
        const D = x.D, cid = x.cid, p = D.plan, title = has(((x.data.gmeta || {})[cid] || {}).title) || has(p.name), nick = nameOf(cid);
        const sv = (x.data.talk || {})[cid], lo = D.d2.talk, fixed = Object.values((x.data.bugs || {})[cid] || {}).find((y) => y.ok && y.k);
        const t = D.d2.talk = lo && (!sv || (lo.at || 0) >= (sv.at || 0)) ? lo : sv ? { ...sv } : { problem: has(p.problem), goal: has(p.goal), key: has(p.ctrl), react: has(p.ok), ask: '', fix: fixed ? has(fixed.t) || A.BUGS[fixed.k] : '', best: '' };
        const img = { a: '', b: D.img || '' }; let own = {};
        const f = (k, l, h) => `<label class="lbl">${l}<textarea class="input" rows="2" data-t="${k}" maxlength="60" placeholder="${h}">${esc(t[k] || '')}</textarea></label>`;
        const pic = (k, l) => `<div class="pbox" data-p="${k}"></div><div class="row" style="margin-top:8px"><label class="btn sm">${l}<input type="file" accept="image/*" data-up="${k}" class="vh"></label><button class="btn sm" data-do="rmimg" data-k="${k}" hidden>빼기</button></div>`;
        const head = (n) => `<div class="row"><span class="num n${n}">${n + 1}</span><span class="ticket">${A.DECK[n][0]}</span></div><h2 style="margin:10px 0">${A.DECK[n][1]}</h2>`;
        r.innerHTML = `<h2 style="margin-bottom:12px">1. 발표자료 3장 채우기</h2><div class="g3">
          <div class="card">${head(0)}${f('problem', '불편했던 점 한 줄', '예: 비 오면 축구를 못 해요')}<p class="lbl" style="margin-bottom:6px">불편했던 장면 (없어도 돼요)</p>${pic('a', '그림 넣기')}</div>
          <div class="card">${head(1)}${f('goal', '하는 일', '예: 빗방울을 피하며 드리블하기')}${f('key', '조작 방법', '예: ← → 방향키')}<p class="lbl" style="margin-bottom:6px">게임 화면</p>${pic('b', '캡처 넣기')}<p class="muted small" style="margin-top:8px">게임을 켜고 <b>Win + Shift + S</b>로 찍은 다음, 여기서 <b>Ctrl + V</b>를 눌러도 들어가요.</p></div>
          <div class="card">${head(2)}${f('ask', 'AI에게 제일 잘 통한 부탁', '예: 점수판을 더 크게 해줘')}${f('fix', '고친 고장 하나 (없어도 돼요)', '예: 공을 두 번 누르면 점수가 안 올랐어요')}</div></div>
          <p class="center lead" style="margin:16px 0 0">글은 짧게, 그림은 크게! 한 장에 한 문장이면 충분해요. <span class="small">얼굴 사진은 넣지 않아요.</span></p>
          <h2 style="margin:30px 0 12px">2. 내 대본</h2><div class="psheet"><div class="card"><div id="sc"></div><label class="switch" style="margin-top:8px"><input type="checkbox" id="sh" ${t.short ? 'checked' : ''}>초록 세 줄만 말할래요</label></div>
          <div class="stack"><div class="card"><h2>대본에 더 넣기</h2>${f('react', '성공하면 어떻게 되나요?', '예: 관중이 환호한다')}${f('best', '내 최고 기록 (없어도 돼요)', '예: 87점')}</div><div class="card center"><h2>1분 연습</h2><div class="disp" id="tm" style="font-size:3.4rem">1:00</div><button class="btn" data-do="time">소리 내어 읽어 보기</button></div></div></div>
          <details class="card" style="margin-top:22px"><summary><b>발표 예시 보기</b></summary><div style="margin-top:16px">${example()}</div></details>
          <h2 style="margin:30px 0 12px">3. 미리 보기</h2><div class="row" id="tabs3" style="margin-bottom:12px">${A.DECK.map((y, n) => `<button class="btn sm" data-do="see" data-n="${n}">${n + 1} ${y[0]}</button>`).join('')}</div><div id="pv3"></div>
          <p class="center" style="margin:18px 0 10px"><b id="ts" role="status">쓰는 대로 저장돼요.</b></p><div class="center"><button class="btn green big" data-do="done"></button></div>`;
        let cur = 0, tick = null;
        const see = () => { $('#pv3').innerHTML = slide(cur, t, title, img); r.querySelectorAll('[data-do=see]').forEach((b) => b.classList.toggle('on', +b.dataset.n === cur)); };
        const d = () => { $('#sc').innerHTML = scriptHTML(t, title, nick); see(); $('[data-do=done]', r).textContent = t.done ? '✔ 발표 준비 끝! (누르면 다시 고치는 중으로)' : '발표 준비 끝!'; };
        const pics = () => r.querySelectorAll('[data-p]').forEach((b) => { const k = b.dataset.p, u = okImg(img[k]); b.innerHTML = u ? `<img src="${u}" alt="">` : '<span class="muted small">아직 없어요</span>'; $(`[data-do=rmimg][data-k=${k}]`, r).hidden = !own[k]; });
        const say = (m) => { const e = $('#ts'); if (e) e.textContent = m; };
        const path = P('talk/' + cid), ipath = P('timg/' + cid); let tid;
        const save = () => { t.at = Date.now(); saveD(); clearTimeout(tid); say('저장하는 중…'); tid = setTimeout(async () => { const o = { at: t.at, short: t.short || null, done: t.done || null }; ['problem', 'goal', 'key', 'react', 'ask', 'fix', 'best'].forEach((k) => { o[k] = has(t[k]).slice(0, 60) || null; }); say(await DB.set(path, o) ? '✔ 저장됐어요. 발표할 때 TV에 나와요.' : '저장하지 못했어요. 인터넷을 확인해 주세요.'); }, 600); };
        async function putImg(k, file) {
          if (!file || !/^image\//.test(file.type)) return toast('그림 파일을 골라 주세요.');
          try {
            const u = URL.createObjectURL(file), im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = u; });
            const s = Math.min(1, 800 / im.width, 600 / im.height), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s));
            const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const v = c.toDataURL('image/jpeg', .78);
            if (!await DB.set(`${ipath}/${k}`, v)) return; if (!r.isConnected) return;
            own[k] = img[k] = v; pics(); cur = k === 'a' ? 0 : 1; see(); toast(`${cur + 1}장에 그림을 넣었어요!`);
          } catch (e) { toast('그림을 넣지 못했어요. 다른 그림으로 해 보세요.'); }
        }
        r.querySelectorAll('[data-t]').forEach((i) => { i.oninput = () => { if (/\n/.test(i.value)) i.value = i.value.replace(/\s*\n\s*/g, ' '); t[i.dataset.t] = i.value; d(); save(); }; i.onfocus = () => { const c = i.closest('.g3 > .card'); if (c) { cur = [...c.parentNode.children].indexOf(c); see(); } }; });
        r.querySelectorAll('[data-up]').forEach((i) => { i.onchange = () => { putImg(i.dataset.up, i.files[0]); i.value = ''; }; });
        $('#sh').onchange = (e) => { t.short = e.target.checked; d(); save(); };
        const onPaste = (e) => { if (!r.isConnected) return removeEventListener('paste', onPaste); const it = [...((e.clipboardData || {}).items || [])].find((y) => /^image\//.test(y.type)); if (!it) return; e.preventDefault(); const c = document.activeElement && document.activeElement.closest('.g3 > .card'); putImg(c && c.contains($('[data-p=a]', r)) ? 'a' : 'b', it.getAsFile()); };
        addEventListener('paste', onPaste);
        acts(r, {
          see(b) { cur = +b.dataset.n; see(); },
          async rmimg(b) { const k = b.dataset.k; if (!await DB.set(`${ipath}/${k}`, null)) return; delete own[k]; img[k] = k === 'b' ? D.img || '' : ''; pics(); see(); },
          time(b) {
            if (tick) { clearInterval(tick); tick = null; b.textContent = '소리 내어 읽어 보기'; $('#tm').textContent = '1:00'; return; }
            const end = Date.now() + 60000; b.textContent = '멈추기';
            tick = setInterval(() => { const e = $('#tm'); if (!r.isConnected || !e) return clearInterval(tick); const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); e.textContent = s ? `0:${String(s).padStart(2, '0')}` : '끝!'; if (!s) { clearInterval(tick); tick = null; b.textContent = '다시 읽어 보기'; } }, 200);
          },
          done() { if (!t.done && !has(t.goal)) return toast('[하는 일]을 먼저 써 주세요.'); t.done = !t.done; d(); save(); if (t.done) toast('준비 끝! 이제 짝에게 한 번 읽어 주세요.'); },
        });
        d(); pics(); if (!sv && has(t.goal)) save(); // 미리 채운 내용도 TV에 나오게
        DB.get(ipath).then((v) => { if (!v || !r.isConnected) return; own = { ...v, ...own }; Object.assign(img, own); pics(); see(); }).catch(() => {});
      },
      show(r) {
        let who, f = null; const fa = fbActs(() => f); acts(r, fa);
        return (ph) => {
          const w = ph.who || ''; if (w === who) return; who = w; f = null;
          if (!w) { r.innerHTML = '<div class="card center"><div style="font-size:4rem">🎤</div><h1>곧 발표를 시작해요</h1><p class="lead">친구가 발표할 때는 손을 멈추고 들어요.</p></div>'; return; }
          const g = (x.data.gmeta || {})[w] || {}, i = (x.data.intro || {})[w] || {}, p = (x.data.plan || {})[w] || {}, t = esc(g.title || p.name || '제목 없는 게임');
          if (w === x.cid) { r.innerHTML = `<div class="card center"><span class="sticker">지금 내 차례!</span><h1 style="margin-top:18px">${t}</h1><div style="max-width:720px;margin:18px auto 0;text-align:left">${(x.data.talk || {})[w] ? scriptHTML(x.data.talk[w], g.title || p.name, nameOf(w)) : A.TALK.map((y, k) => `<div class="cm" style="font-size:1.2rem"><b>${k + 1}</b> ${y}</div>`).join('')}</div></div>`; return; }
          f = fbForm('stars2', w, A.STARS);
          r.innerHTML = `<div class="card"><span class="ticket">지금 발표</span><h1 style="margin-top:12px">${t} <span class="muted small">${esc(nameOf(w))}</span></h1><p class="lead">${esc(((x.data.talk || {})[w] || {}).goal || i.a || p.goal || '')}</p><h2 style="margin:20px 0 12px">반응을 골라 응원해요</h2>${f.html}</div>`; fa.open(f);
        };
      },
      cup(r) {
        let who, open; r.innerHTML = '<div id="aw"></div><div id="cu"><div id="cg"></div><h2 style="margin:30px 0 4px">인기상 투표</h2><p class="muted" style="margin-bottom:14px">가장 마음에 든 친구 게임을 하나 골라요. 바꿀 수 있어요.</p><div class="gal" id="vt"></div></div>';
        acts(r, { v: (b) => DB.set(P('vote/' + x.cid), b.dataset.id) });
        const post = async (e) => {
          e.preventDefault(); const own = who, v = $('#sc').value.trim(), n = Math.floor(Number(v)); if (!v || !(n >= 0 && n <= 9999999)) return toast('점수를 숫자로 적어 주세요.');
          const old = ((x.data.cup || {})[own] || {})[x.cid]; $('#sc').value = '';
          if (old !== undefined && old >= n) return toast(`최고 점수 ${old}점이 그대로 남아요.`);
          if (await DB.set(P(`cup/${own}/${x.cid}`), n)) toast('순위표에 올렸어요!');
        };
        return (ph) => {
          const w = ph.who || '';
          if (!!ph.open !== open) { open = !!ph.open; $('#cu').hidden = open; if (open) { who = undefined; $('#cg').innerHTML = ''; } else $('#aw').innerHTML = ''; }
          if (open) { $('#aw').innerHTML = awards(x.data, w, nameOf); return; }
          if (w !== who) {
            who = w; const g = (x.data.gmeta || {})[w];
            $('#cg').innerHTML = g ? `<div class="card stack"><h2>대결 게임: ${esc(g.title)} <span class="muted small">${esc(nameOf(w))}</span></h2><div id="cs"></div><form class="row" id="sf"><input class="input grow" style="width:auto;font-size:1.2rem" id="sc" type="number" inputmode="numeric" min="0" max="9999999" aria-label="내 점수" placeholder="게임이 끝나면 내 점수 적기"><button class="btn pri">점수 올리기</button></form><p><b id="mr"></b></p><div id="rk"></div></div>` : '<div class="card center"><div style="font-size:4rem">🏆</div><h1>대결 게임을 고르는 중</h1><p class="lead">선생님이 고르면 여기에 나타나요.</p></div>';
            if (g) { load($('#cs'), w); $('#sf').onsubmit = post; }
          }
          if ($('#rk')) { const k = ranks(x.data, w), m = k.find((y) => y.c === x.cid); $('#mr').textContent = m ? `내 최고 ${m.v}점 · 지금 ${m.r}등` : ''; $('#rk').innerHTML = rankRows(k.slice(0, 5), nameOf); }
          const mine = (x.data.vote || {})[x.cid];
          $('#vt').innerHTML = friends().map(([c, m]) => `<button class="opt" data-do="v" data-id="${esc(c)}" aria-pressed="${mine === c}">${mine === c ? '💖 ' : ''}${esc(m.title)}<br><span class="muted small">${esc(nameOf(c))}</span></button>`).join('') || '<p class="muted">아직 제출한 친구가 없어요.</p>';
        };
      },
    };
  }

  /* ================= 선생님 화면 ================= */
  function teacher(x) {
    const { P, setPh, nameOf, pl, N, tile, pv, fbList, dc, A0, modal } = x;
    const none = '<p class="muted">아직 제출한 게임이 없어요.</p>', num = (o) => Object.keys(o || {}).length;
    const games = () => Object.entries(x.data.gmeta || {}).filter(([c]) => pl()[c]).map(([c, m]) => ({ c, m, n: num((x.data.stars2 || {})[c]) }));
const pics = async (c) => { const [t, p] = await Promise.all([DB.get(P('timg/' + c)), DB.get(P('pimg/' + c))]).catch(() => [null, null]); return { a: (t || {}).a, b: (t || {}).b || p }; }; // 발표 그림. 캡처가 없으면 기획서 그림
    const done = () => games().filter((g) => today(g.m.at)).length;
    const card = (g, t, act = 'play', path = 'stars2') => `<button class="gcard" data-do="${act}" data-path="${path}" data-id="${esc(g.c)}"><div class="t">${esc(g.m.title)}</div><div class="muted">${esc(nameOf(g.c))}</div><b class="small">${t}</b></button>`;
    const fresh = () => games().sort((a, b) => b.m.at - a.m.at).map((g) => card(g, today(g.m.at) ? '▶ TV로 해보기 · 오늘 냄' : '▶ 첫날 게임')).join('') || none;
    const work = (tiles) => (r) => { r.innerHTML = '<div class="g3" id="ts"></div><h2 style="margin:28px 0 14px">제출한 게임</h2><div class="gal" id="gl"></div>'; acts(r, A0); return () => { $('#ts').innerHTML = tiles(pv()); $('#gl').innerHTML = fresh(); }; };
    const steps = (k) => work((v) => [1, 2].map((n) => tile(v.filter((y) => (y[k] || 0) >= n).length, `${n}개 이상 성공`)).join('') + tile(done(), '오늘 게임 제출'));
    return {
      refine(r) {
        r.className = 'gal'; r.style.gridTemplateColumns = 'repeat(auto-fill, minmax(320px, 1fr))';
        acts(r, { async show(b) { const id = b.dataset.id, p = (x.data.plan || {})[id] || {}, img = await DB.get(P('pimg/' + id)); modal(`<div class="row" style="margin-bottom:16px"><h1 class="grow">${esc(p.name || '이름 없는 게임')} <span class="muted small">${esc(nameOf(id))}</span></h1><button class="btn sm" data-do="close">닫기</button></div>${A.planHTML(p, img)}`, {}); } });
        const line = (l, v) => `<div style="margin-top:6px"><span class="muted small">${l}</span> <b${has(v) ? '' : ' style="color:var(--bad)"'}>${esc(has(v) || '비어 있어요')}</b></div>`;
        return () => {
          r.innerHTML = Object.keys(pl()).map((c) => ({ c, p: (x.data.plan || {})[c] || {}, k: ((x.data.prog || {})[c] || {}).refine || 0 })).sort((a, b) => a.k - b.k || A.filled(a.p) - A.filled(b.p)).map(({ c, p, k }) => `<button class="gcard" data-do="show" data-id="${esc(c)}"><div class="row"><div class="t grow">${esc(p.name || '이름 없는 게임')}</div><b class="small">${k === A.CHK5.length ? '✔ 확인 끝' : `확인 ${k}/${A.CHK5.length}`}</b></div><div class="muted">${esc(nameOf(c))} · ${A.filled(p)}/${A.PLAN.length}칸</div>${line('하는 일', p.goal)}${line('점수', p.r1)}${line('끝', p.r2)}</button>`).join('') || '<p class="lead">학생을 기다리는 중…</p>';
        };
      },
      build: work((v) => tile(v.filter((y) => y.build).length, '첫 요청 복사') + tile(v.filter((y) => today(y.runAt)).length, '오늘 게임 실행') + tile(done(), '오늘 게임 제출')),
      deco: steps('deco'), score: steps('score'), react: steps('react'),
      tryout(r) { r.innerHTML = '<div class="gal" id="gl"></div>'; acts(r, A0); return () => { $('#gl').innerHTML = games().sort((a, b) => a.n - b.n).map((g) => card(g, `▶ TV로 해보기 · 반응 ${g.n}개`)).join('') || none; }; },
      bugs(r) {
        r.innerHTML = '<div class="g3" id="ts"></div><h2 style="margin:28px 0 14px">게임마다 받은 쪽지</h2><div class="gal" id="gl"></div>'; acts(r, A0);
        return () => {
          const gs = games().map((g) => { const l = Object.values((x.data.bugs || {})[g.c] || {}), b = l.filter((y) => y.k); return { ...g, all: l.length, bad: b.length, ok: b.filter((y) => y.ok).length }; }), sum = (k) => gs.reduce((a, g) => a + g[k], 0);
          $('#ts').innerHTML = tile(sum('all'), '보낸 쪽지') + tile(sum('bad'), '찾은 고장') + tile(sum('ok'), '고친 고장');
          $('#gl').innerHTML = gs.sort((a, b) => a.all - b.all).map((g) => card(g, g.all ? `남은 고장 ${g.bad - g.ok} · 고침 ${g.ok}` : '아직 아무도 안 해 봤어요', 'play', 'bugs')).join('') || none;
        };
      },
      final(r) {
        r.innerHTML = '<div class="g3" id="ts"></div><div class="card" style="margin-top:22px"><h2 style="margin-bottom:12px">오늘 아직 제출하지 않은 학생</h2><div class="chips" id="no"></div></div><h2 style="margin:28px 0 14px">제출한 게임</h2><div class="gal" id="gl"></div>'; acts(r, A0);
        return () => {
          const left = Object.keys(pl()).filter((c) => !today(((x.data.gmeta || {})[c] || {}).at));
          $('#ts').innerHTML = tile(`${done()}/${N()}`, '오늘 게임 제출') + tile(pv().filter((y) => y.final === A.CHK8.length).length, '마지막 확인 끝') + tile(games().length, '모두 제출한 게임');
          $('#no').innerHTML = left.map((c) => `<span class="chip">${esc(nameOf(c))}</span>`).join('') || '<b>모두 제출했어요!</b>'; $('#gl').innerHTML = fresh();
        };
      },
      talk(r) {
        r.innerHTML = `<div class="card">${example()}</div><div class="g3" id="ts" style="margin-top:22px"></div><h2 style="margin:28px 0 14px">학생들의 발표자료</h2><div class="gal" id="gl"></div>`;
        const tt = (c) => ((x.data.gmeta || {})[c] || {}).title || ((x.data.plan || {})[c] || {}).name || '';
        acts(r, { async see(b) {
          const c = b.dataset.id, im = await pics(c), t = () => (x.data.talk || {})[c] || {};
          modal(`<div class="row" style="margin-bottom:14px"><h2 class="grow">${esc(tt(c) || '제목 없는 게임')} <span class="muted small">${esc(nameOf(c))}</span></h2>${A.DECK.map((y, n) => `<button class="btn sm" data-do="pg" data-n="${n}">${n + 1} ${y[0]}</button>`).join('')}<button class="btn sm" data-do="pg" data-n="3">대본</button><button class="btn sm" data-do="close">닫기</button></div><div id="dv"></div>`, { pg: (y) => go(+y.dataset.n) });
          const go = (n) => { $('#dv').innerHTML = n < 3 ? slide(n, t(), tt(c), im) : scriptHTML(t(), tt(c), nameOf(c)); document.querySelectorAll('#overlay [data-do=pg]').forEach((y) => y.classList.toggle('on', +y.dataset.n === n)); }; go(0);
        } });
        return () => {
          const l = Object.keys(pl()), tk = x.data.talk || {}, ok = l.filter((c) => (tk[c] || {}).done);
          $('#ts').innerHTML = tile(`${ok.length}/${l.length}`, '발표 준비 끝') + tile(l.filter((c) => tk[c] && !tk[c].done).length, '만드는 중') + tile(l.filter((c) => !tk[c]).length, '아직 시작 안 함');
          $('#gl').innerHTML = l.sort((a, b) => !!(tk[a] || {}).done - !!(tk[b] || {}).done).map((c) => tk[c] ? `<button class="gcard" data-do="see" data-id="${esc(c)}"><div class="t">${esc(tt(c) || '제목 없는 게임')}</div><div class="muted">${esc(nameOf(c))}</div><b class="small">${tk[c].done ? '✔ 준비 끝' : '만드는 중'} · 눌러서 보기</b></button>` : `<div class="gcard"><div class="t">${esc(tt(c) || '제목 없는 게임')}</div><div class="muted">${esc(nameOf(c))}</div><b class="small">아직 시작 안 함</b></div>`).join('') || '<p class="muted">학생을 기다리는 중…</p>';
        };
      },
      show(r) {
        let who; r.innerHTML = '<div id="cur"></div><div id="fb" style="margin-top:14px"></div><div class="ctrl"><button class="btn big pri" data-do="next">다음 발표자 뽑기</button><button class="btn big" data-do="again" hidden>다시 뽑기</button><button class="btn big" data-do="clear" hidden>처음부터 다시</button></div><div class="card" style="margin-top:22px"><h2 id="ln" style="margin-bottom:12px"></h2><div class="chips" id="od"></div></div>';
        const ready = () => Object.keys(pl()).filter((c) => (x.data.gmeta || {})[c] || A.filled((x.data.plan || {})[c]) > 2), sh = () => x.data.shown || {};
        const go = async (c) => { await DB.set(P('shown/' + c), true); setPh({ act: 'show', q: 0, who: c }); };
        acts(r, { dc, who: (b) => go(b.dataset.id), next() { const l = ready().filter((c) => !sh()[c]); if (!l.length) return toast('모두 발표했어요! 다시 하려면 [처음부터 다시]를 누르세요.'); go(l[Math.floor(Math.random() * l.length)]); },
          async again() { // 방금 뽑은 사람은 안 한 것으로 되돌리고 다른 사람을 뽑기
            const w = x.ph().who, l = ready().filter((c) => c !== w && !sh()[c]); if (!w) return;
            if (!l.length) return toast('뽑을 다른 사람이 없어요. [처음부터 다시]를 누르세요.');
            await DB.remove(P('shown/' + w)); go(l[Math.floor(Math.random() * l.length)]);
          },
          async clear() { if (!confirm('누가 발표했는지 기록을 지우고 처음부터 뽑을까요?\n발표자료와 받은 반응은 그대로 남아요.')) return; if (await DB.set(P('shown'), null)) { await setPh({ act: 'show', q: 0 }); toast('지웠어요. 처음부터 뽑을 수 있어요.'); } } });
        return async (ph) => {
          const w = ph.who || '', l = ready();
          $('[data-do=again]', r).hidden = !w; $('[data-do=clear]', r).hidden = !w && !Object.keys(sh()).length;
          $('#ln').textContent = `발표할 사람 (${l.filter((c) => sh()[c]).length}/${l.length}명 했어요)`;
          $('#od').innerHTML = l.map((c) => `<button class="chip ${sh()[c] ? 'ok' : ''}" data-do="who" data-id="${esc(c)}">${sh()[c] ? '✔ ' : ''}${esc(nameOf(c))}</button>`).join('');
          $('#fb').innerHTML = w ? fbList('stars2', w, A.STARS) : '';
          if (w === who) return; who = w; const box = $('#cur');
          if (!w) { box.innerHTML = '<div class="card center" style="padding:50px 20px"><div style="font-size:5rem">🎤</div><h1>누가 먼저 발표할까요?</h1><p class="lead">발표자를 뽑으면 게임이 여기에 바로 열려요.</p></div>'; return; }
          const g = (x.data.gmeta || {})[w] || {}, i = (x.data.intro || {})[w] || {}, p = (x.data.plan || {})[w] || {}, tk = (x.data.talk || {})[w], a = (tk || {}).goal || i.a || p.goal, title = g.title || p.name;
          // 발표자료를 안 만든 학생은 기획서로 채워서 보여 줌
          const T = () => (x.data.talk || {})[w] || { problem: p.problem, goal: i.a || p.goal, key: p.ctrl, react: p.ok, ask: '', fix: '' };
          const D3 = A.DECK.map((y, n) => [String(n), `${n + 1} ${y[0]}`]), PG = [D3[0], D3[1], ['g', '▶ 게임 시연'], D3[2], ['s', '📜 대본']]; // 대본 순서: 문제 → 게임 → 시연 → 비법
          box.innerHTML = `<div class="card"><h1>${esc(title || '제목 없는 게임')} <span class="muted small">${esc(nameOf(w))}</span></h1>${a ? `<p class="lead">${esc(a)}</p>` : ''}${i.b && !tk ? `<p style="margin:8px 0"><span class="ticket">가장 좋아진 점</span> <b>${esc(i.b)}</b></p>` : ''}<div class="row" id="dk">${PG.map(([k, l]) => `<button class="btn sm" data-k="${k}">${l}</button>`).join('')}<span class="grow"></span><button class="btn sm pri" data-k="big">⛶ 크게 띄우기</button></div>${tk ? '' : '<p class="muted small" style="margin-top:6px">발표자료를 만들지 않아서 기획서 내용으로 보여 줘요.</p>'}<div id="ps" style="margin-top:14px"></div></div>`;
          const [c, im] = await Promise.all([g.title ? DB.get(P('games/' + w)) : null, pics(w)]), b = $('#ps', box); if (who !== w || !b) return;
          const page = (k, el, big) => {
            if (k === 'g') { if (c) play(el, String(c), false); else el.innerHTML = A.planHTML(p, ''); }
            else if (k === 's') el.innerHTML = `<div class="tslide sc"><div class="row"><span class="ticket">대본</span><span class="grow"></span><b class="small">${esc(title || '')}</b></div><div style="margin-top:14px">${scriptHTML({ ...T(), short: false }, title, nameOf(w))}</div></div>`;
            else el.innerHTML = slide(+k, T(), title, im);
            if (big) el.querySelector('.tslide')?.classList.add('huge');
          };
          let cur = c || !tk ? 'g' : '0';
          const open = (k) => { cur = k; box.querySelectorAll('#dk [data-k]').forEach((y) => y.classList.toggle('on', y.dataset.k === k)); page(k, b); };
          const stage = () => { // 전체 화면 발표: ← → 로 넘기기, Esc 로 닫기
            const ov = document.createElement('div'); ov.className = 'stage'; ov.tabIndex = -1;
            ov.innerHTML = `<div class="stbar"><b>${esc(title || '')} <span class="small">${esc(nameOf(w))}</span></b><span class="grow"></span>${PG.map(([k, l]) => `<button class="btn sm" data-k="${k}">${l}</button>`).join('')}<button class="btn sm" data-k="x">닫기 ✕</button></div><div class="stbody"></div><button class="stnav l" data-k="prev" aria-label="이전">‹</button><button class="stnav r" data-k="next" aria-label="다음">›</button>`;
            document.body.append(ov); const body = $('.stbody', ov); let n = PG.findIndex(([k]) => k === cur);
            const show = () => { const k = PG[n][0]; ov.querySelectorAll('.stbar [data-k]').forEach((y) => y.classList.toggle('on', y.dataset.k === k)); page(k, body, true); };
            const close = () => { removeEventListener('keydown', key, true); ov.remove(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); open(PG[n][0]); };
            const go = (d) => { n = (n + d + PG.length) % PG.length; show(); };
            const key = (e) => { if (!ov.isConnected) return removeEventListener('keydown', key, true); if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (['ArrowRight', 'PageDown', ' '].includes(e.key) && !(e.target.closest && e.target.closest('iframe'))) { e.preventDefault(); go(1); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(-1); } };
            ov.onclick = (e) => { const y = e.target.closest('[data-k]'); if (!y) return; const k = y.dataset.k; if (k === 'x') close(); else if (k === 'prev') go(-1); else if (k === 'next') go(1); else { n = PG.findIndex(([q]) => q === k); show(); } };
            addEventListener('keydown', key, true); document.addEventListener('fullscreenchange', function f() { if (!document.fullscreenElement) { document.removeEventListener('fullscreenchange', f); if (ov.isConnected) close(); } });
            show(); ov.focus(); if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {});
          };
          $('#dk', box).onclick = (e) => { const y = e.target.closest('[data-k]'); if (!y) return; if (y.dataset.k === 'big') stage(); else open(y.dataset.k); };
          document.querySelectorAll('.stage').forEach((s) => s.remove()); open(cur);
        };
      },
      cup(r) {
        let who, open; const cur = () => x.ph(), set = (o) => setPh({ act: 'cup', q: 0, ...o });
        acts(r, { pick: (b) => set({ who: b.dataset.id }), re: () => set({}), op: () => set({ who: cur().who || null, open: !cur().open }), ds(b) { if (confirm(`${nameOf(b.dataset.id)}의 점수를 지울까요?`)) DB.remove(P(`cup/${cur().who}/${b.dataset.id}`)); } });
        return (ph) => {
          const w = ph.who || '';
          if (ph.open) { open = true; r.innerHTML = `${awards(x.data, w, nameOf)}<div class="ctrl"><button class="btn" data-do="op">대결로 돌아가기</button></div>`; return; }
          if (w !== who || open) {
            who = w; open = false;
            r.innerHTML = w ? `<div class="cupg"><div class="card"><h2 style="margin-bottom:12px">대결 게임: ${esc(((x.data.gmeta || {})[w] || {}).title || '')} <span class="muted small">${esc(nameOf(w))}</span></h2><div id="ps"></div></div><div class="card"><h2>순위표</h2><div id="rk"></div></div></div><h2 class="center" style="margin-top:20px" id="vn"></h2><div class="ctrl"><button class="btn" data-do="re">다른 게임 고르기</button><button class="btn big pri" data-do="op">시상식 열기</button></div>` : '<h2 style="margin-bottom:14px">대결할 게임을 하나 고르세요</h2><div class="gal" id="gl"></div>';
            if (w) DB.get(P('games/' + w)).then((c) => { const b = $('#ps', r); if (c && b && who === w) play(b, String(c), false); });
          }
          if (w) { $('#rk').innerHTML = rankRows(ranks(x.data, w).slice(0, 10), nameOf, true) || '<p class="muted" style="padding:20px 0">첫 점수를 기다리는 중…</p>'; $('#vn').textContent = `인기상 투표 ${Object.keys(x.data.vote || {}).filter((c) => pl()[c]).length}/${N()}명`; }
          else $('#gl').innerHTML = games().sort((a, b) => b.n - a.n).map((g) => card(g, `이 게임으로 대결 · 반응 ${g.n}개`, 'pick')).join('') || none;
        };
      },
    };
  }
  VP.day2 = { student, teacher };
})();
