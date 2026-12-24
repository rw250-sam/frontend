import { app } from "./firebase-config.js";
import { getFirestore, collection, query, orderBy, onSnapshot } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
$("year").textContent = new Date().getFullYear();

$("menu").onclick = () => $("menu").setAttribute("aria-expanded", $("links").classList.toggle("open"));
$("links").onclick = () => $("links").classList.remove("open");

let clicks = [];
$("logo").onclick = () => {
  const now = Date.now();
  clicks = [...clicks.filter((t) => now - t < 2000), now];
  if (clicks.length >= 5) location.href = "admin.html";
};

const observer = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) e.target.classList.add("show");
}), { threshold: 0.1 });
document.querySelectorAll(".fade").forEach((el) => observer.observe(el));

function open(p) {
  $("m-img").src = p.imageUrl;
  $("m-img").alt = p.title;
  $("m-title").textContent = p.title;
  $("m-meta").textContent = `${p.category}, ${p.location}, ${p.year}`;
  $("m-desc").textContent = p.description;
  $("modal").showModal();
}
$("close").onclick = () => $("modal").close();

function card(p) {
  const button = document.createElement("button");
  button.className = "card";
  const img = Object.assign(document.createElement("img"), { src: p.imageUrl, alt: p.title, loading: "lazy" });
  const title = Object.assign(document.createElement("h3"), { textContent: p.title });
  const meta = Object.assign(document.createElement("span"), { textContent: `${p.location}, ${p.year}, ${p.category}` });
  button.append(img, title, meta);
  button.onclick = () => open(p);
  return button;
}

onSnapshot(query(collection(getFirestore(app), "projects"), orderBy("createdAt", "desc")), (snap) => {
  $("grid").replaceChildren(...snap.docs.map((d) => card(d.data())));
  $("status").textContent = snap.empty ? "Projects coming soon." : "";
}, (error) => {
  console.error(error);
  $("status").textContent = "Projects could not be loaded. Please try again later.";
});
