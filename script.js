const PAGE_SIZE = 100;
const state = { all: [], filtered: [], page: 1, sort: "artista", direction: 1, query: "" };
const $ = (id) => document.getElementById(id);
const normalize = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
const collator = new Intl.Collator("pt-BR", {numeric:true, sensitivity:"base"});
const fields = ["artista","musica","codigo","letra"];

async function init(){
  try{
    const response = await fetch("./musicas.json");
    if(!response.ok) throw new Error("Não foi possível carregar musicas.json");
    state.all = await response.json();
    $("totalRecords").textContent = state.all.length.toLocaleString("pt-BR");
    $("searchInput").addEventListener("input", e => {state.query=e.target.value; applyFilters();});
    $("clearSearch").addEventListener("click", () => {$("searchInput").value="";state.query="";applyFilters();$("searchInput").focus();});
    $("sortField").addEventListener("change", e => {state.sort=e.target.value;state.page=1;render();});
    $("sortDirection").addEventListener("click", () => {state.direction *= -1;render();});
    $("resetButton").addEventListener("click", reset);
    document.querySelectorAll(".th-sort").forEach(btn => btn.addEventListener("click", () => {
      const field=btn.dataset.sort;
      if(state.sort===field) state.direction *= -1; else {state.sort=field;state.direction=1;}
      $("sortField").value=field;state.page=1;render();
    }));
    $("firstPage").addEventListener("click",()=>goto(1));
    $("prevPage").addEventListener("click",()=>goto(state.page-1));
    $("nextPage").addEventListener("click",()=>goto(state.page+1));
    $("lastPage").addEventListener("click",()=>goto(pageCount()));
    $("goPage").addEventListener("click",()=>goto(Number($("pageInput").value)));
    $("pageInput").addEventListener("keydown",e=>{if(e.key==="Enter")goto(Number(e.target.value));});
    applyFilters();
  }catch(error){
    $("musicRows").innerHTML='<tr><td colspan="4" class="empty">Erro ao carregar os dados. Confira se o arquivo <strong>musicas.json</strong> está na mesma pasta do site.</td></tr>';
    $("totalRecords").textContent="Erro";
    console.error(error);
  }
}
function applyFilters(){
  const q=normalize(state.query.trim());
  state.filtered = q ? state.all.filter(item=>fields.some(field=>normalize(item[field]).includes(q))) : state.all.slice();
  state.page=1;render();
}
function pageCount(){return Math.max(1,Math.ceil(state.filtered.length/PAGE_SIZE));}
function goto(page){state.page=Math.min(pageCount(),Math.max(1,Number.isFinite(page)?page:1));render();}
function reset(){
  $("searchInput").value="";$("sortField").value="artista";
  state.query="";state.sort="artista";state.direction=1;state.page=1;applyFilters();
}
function render(){
  const sorted=state.filtered.slice().sort((a,b)=>collator.compare(a[state.sort]||"",b[state.sort]||"")*state.direction);
  const pages=pageCount();state.page=Math.min(state.page,pages);
  const start=(state.page-1)*PAGE_SIZE;
  const current=sorted.slice(start,start+PAGE_SIZE);
  $("filteredRecords").textContent=state.filtered.length.toLocaleString("pt-BR");
  $("rangeText").textContent=state.filtered.length ? `Exibindo ${ (start+1).toLocaleString("pt-BR") }–${Math.min(start+PAGE_SIZE,state.filtered.length).toLocaleString("pt-BR")} de ${state.filtered.length.toLocaleString("pt-BR")} registros` : "Nenhum registro encontrado";
  $("pageInfo").textContent=`Página ${state.page} de ${pages}`;
  $("pageInput").value=state.page;$("pageInput").max=pages;
  $("firstPage").disabled=$("prevPage").disabled=state.page===1;
  $("lastPage").disabled=$("nextPage").disabled=state.page===pages;
  $("sortDirection").textContent=state.direction===1?"A → Z":"Z → A";
  document.querySelectorAll(".th-sort").forEach(btn=>{
    const active=btn.dataset.sort===state.sort;
    btn.querySelector("span").textContent=active?(state.direction===1?"▲":"▼"):"";
    btn.setAttribute("aria-label",`Classificar por ${btn.dataset.sort}${active?(state.direction===1?" crescente":" decrescente"):""}`);
  });
  const tbody=$("musicRows");
  if(!current.length){tbody.innerHTML='<tr><td colspan="4" class="empty">Nenhuma música corresponde à pesquisa.</td></tr>';return;}
  tbody.innerHTML=current.map(item=>`<tr><td>${escapeHTML(item.artista)}</td><td>${escapeHTML(item.musica)}</td><td>${escapeHTML(item.codigo)}</td><td>${escapeHTML(item.letra)}</td></tr>`).join("");
}
function escapeHTML(value){
  return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
init();
