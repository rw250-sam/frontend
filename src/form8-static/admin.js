import { app } from "./firebase-config.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { getFirestore, collection, query, orderBy, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-storage.js";

const $ = (id) => document.getElementById(id);
const auth = getAuth(app), db = getFirestore(app), storage = getStorage(app);
let stop = null;

onAuthStateChanged(auth, (user) => {
  $("login").hidden = !!user;
  $("dashboard").hidden = !user;
  stop?.();
  stop = user ? onSnapshot(query(collection(db, "projects"), orderBy("createdAt", "desc")), render) : null;
});

$("login").onsubmit = async (e) => {
  e.preventDefault();
  $("login-msg").textContent = "";
  try {
    await signInWithEmailAndPassword(auth, $("email").value, $("password").value);
    e.target.reset();
  } catch {
    $("login-msg").textContent = "Login failed. Check your email and password.";
  }
};
$("logout").onclick = () => signOut(auth);

$("add").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target, button = form.querySelector("button");
  const data = new FormData(form), file = data.get("image");
  if (!file.type.startsWith("image/") || file.size >= 5 * 1024 * 1024) {
    $("add-msg").textContent = "Choose an image smaller than 5 MB.";
    return;
  }
  button.disabled = true;
  $("add-msg").textContent = "Uploading…";
  const imagePath = `projects/${crypto.randomUUID()}`;
  const fileRef = ref(storage, imagePath);
  try {
    await uploadBytes(fileRef, file, { contentType: file.type });
    await addDoc(collection(db, "projects"), {
      title: data.get("title").trim(),
      location: data.get("location").trim(),
      year: Number(data.get("year")),
      category: data.get("category"),
      description: data.get("description").trim(),
      imageUrl: await getDownloadURL(fileRef),
      imagePath,
      createdAt: serverTimestamp()
    });
    form.reset();
    $("add-msg").textContent = "Project added.";
  } catch (error) {
    console.error(error);
    await deleteObject(fileRef).catch(() => {});
    $("add-msg").textContent = "Could not add the project. Check your Firebase rules.";
  }
  button.disabled = false;
};

function render(snap) {
  $("list").replaceChildren(...snap.docs.map((d) => {
    const p = d.data();
    const li = document.createElement("li");
    const name = Object.assign(document.createElement("span"), { textContent: `${p.title} (${p.year})` });
    const del = Object.assign(document.createElement("button"), { textContent: "Delete" });
    del.onclick = async () => {
      if (!confirm(`Delete "${p.title}"?`)) return;
      try {
        await deleteDoc(doc(db, "projects", d.id));
        await deleteObject(ref(storage, p.imagePath));
      } catch (error) {
        console.error(error);
        alert("Delete failed.");
      }
    };
    li.append(name, del);
    return li;
  }));
}
