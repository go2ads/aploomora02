import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, onSnapshot, addDoc, query, orderBy, limit, updateDoc, serverTimestamp, getDoc, where, runTransaction } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCq_g_twZek_37QRQXrmP-eFOoAnn3bDrk",
  authDomain: "ap-loomora.firebaseapp.com",
  projectId: "ap-loomora",
  storageBucket: "ap-loomora.firebasestorage.app",
  messagingSenderId: "327767330027",
  appId: "1:327767330027:web:01854ea3c8ef2fc74f82ae"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
// Keep customer sessions signed in across refreshes and browser restarts until manual logout.
setPersistence(auth, browserLocalPersistence).catch(err => console.warn("Could not set local auth persistence", err));
const db = getFirestore(app);
const ADMIN_EMAIL = "aploomora@gmail.com";

window.aplFirebase = {
  auth,
  onAuthStateChanged(callback) { return onAuthStateChanged(auth, callback); },
  async signIn(email, password) {
    const result = await signInWithEmailAndPassword(auth, email, password);
    if ((result.user.email || "").toLowerCase() !== ADMIN_EMAIL) {
      await signOut(auth);
      throw new Error("This account is not authorised as the store admin.");
    }
    return result.user;
  },
  async registerCustomer(email, password, marketingConsent = false) { const user=(await createUserWithEmailAndPassword(auth, email, password)).user; await this.saveCustomerProfile(user,{marketingConsent}); return user; },
  async loginCustomer(email, password) { return (await signInWithEmailAndPassword(auth, email, password)).user; },
  async signOut() { return signOut(auth); },
  async saveCustomerProfile(user, extra = {}) {
    if (!user) return;
    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      email: user.email || "",
      displayName: user.displayName || extra.name || "",
      ...(typeof extra.marketingConsent === "boolean" ? { marketingConsent: extra.marketingConsent, marketingConsentUpdatedAt: serverTimestamp() } : {}),
      updatedAt: serverTimestamp(),
      createdAtClient: Date.now()
    }, { merge: true });
  },
  async loadAdminCustomers() {
    if ((auth.currentUser?.email || "").toLowerCase() !== ADMIN_EMAIL) throw new Error("Admin access required.");
    const snap = await getDocs(collection(db, "users"));
    const result = [];
    for (const d of snap.docs) {
      const profile = d.data();
      const addrSnap = await getDocs(collection(db, "users", d.id, "addresses"));
      const addresses = addrSnap.docs.map(x => x.data());
      result.push({ uid: d.id, ...profile, addresses });
    }
    return result;
  },
  async loadProducts() {
    const snap = await getDocs(collection(db, "products"));
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
  },
  // Public read-only live subscription keeps mobile and desktop storefronts in sync.
  watchProducts(callback, onError) {
    return onSnapshot(collection(db, "products"), snap => {
      callback(snap.docs.map(d => ({ ...d.data(), id: d.id })));
    }, error => {
      console.error("Firestore product subscription failed:", error);
      if (onError) onError(error);
    });
  },
  async saveProduct(product) {
    const id = String(product.id);
    const data = { ...product, id, updatedAt: new Date().toISOString() };
    // Never store image bytes/base64 in Firestore. Use a hosted HTTPS image URL.
    if (typeof data.image === "string" && data.image.startsWith("data:")) data.image = "";
    if (Array.isArray(data.images)) data.images = data.images.filter(x => typeof x === "string" && /^https:\/\//i.test(x));
    await setDoc(doc(db, "products", id), data, { merge: true });
    return data;
  },
  async deleteProduct(id) { await deleteDoc(doc(db, "products", String(id))); },
  async saveShoppingState(state) {
    if (!auth.currentUser) throw new Error("Please sign in to sync your cart and wishlist.");
    const ref = doc(db, "users", auth.currentUser.uid, "shoppingState", "current");
    await setDoc(ref, {
      cart: Array.isArray(state.cart) ? state.cart : [],
      wishlist: Array.isArray(state.wishlist) ? state.wishlist : [],
      abandonedCheckout: Array.isArray(state.abandonedCheckout) ? state.abandonedCheckout : [],
      updatedAt: serverTimestamp()
    }, { merge: true });
  },
  async loadShoppingState() {
    if (!auth.currentUser) throw new Error("Please sign in to sync your cart and wishlist.");
    const ref = doc(db, "users", auth.currentUser.uid, "shoppingState", "current");
    const snap = await getDoc(ref);
    return snap.exists() ? snap.data() : null;
  },
  async loadSavedAddresses() {
    if (!auth.currentUser) throw new Error("Please sign in to manage saved addresses.");
    const snap = await getDocs(collection(db, "users", auth.currentUser.uid, "addresses"));
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
  },
  async saveAddress(address, id) {
    if (!auth.currentUser) throw new Error("Please sign in to save an address.");
    const ref = id ? doc(db, "users", auth.currentUser.uid, "addresses", String(id)) : doc(collection(db, "users", auth.currentUser.uid, "addresses"));
    await setDoc(ref, { ...address, updatedAtClient: Date.now(), updatedAt: serverTimestamp() }, { merge: true });
    await setDoc(doc(db, "users", auth.currentUser.uid), { uid: auth.currentUser.uid, email: auth.currentUser.email || "", displayName: address.name || "", updatedAt: serverTimestamp() }, { merge: true });
    return ref.id;
  },
  async deleteAddress(id) {
    if (!auth.currentUser) throw new Error("Please sign in to delete an address.");
    await deleteDoc(doc(db, "users", auth.currentUser.uid, "addresses", String(id)));
  },
  async createOrder(order) {
    if (!auth.currentUser) throw new Error("Please login before placing your order.");
    const now = order.created ? new Date(order.created) : new Date();
    const dateKey = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}`;
    const requestKey = String(order.idempotencyKey || "");
    if (!requestKey) throw new Error("Order confirmation token is missing. Please go back and confirm again.");
    const requestRef = doc(db, "orderRequests", requestKey);
    const counterRef = doc(db, "orderCounters", dateKey);
    const orderRef = doc(collection(db, "orders"));
    const trackingRef = doc(db, "orderTracking", orderRef.id);
    let finalOrderCode = "", finalOrderId = orderRef.id;
    const { idempotencyKey, ...orderPayload } = order;
    await runTransaction(db, async (transaction) => {
      const requestSnap = await transaction.get(requestRef);
      if (requestSnap.exists()) {
        const previous = requestSnap.data();
        if (previous.customerUid !== auth.currentUser.uid) throw new Error("This order request belongs to another account.");
        finalOrderId = previous.orderId;
        finalOrderCode = previous.orderCode;
        return;
      }
      const counterSnap = await transaction.get(counterRef);
      const nextSequence = (counterSnap.exists() ? Number(counterSnap.data().lastSequence) || 0 : 0) + 1;
      finalOrderCode = `${order.orderCode}-${String(nextSequence).padStart(3,"0")}`;
      const payload = { ...orderPayload, orderCode: finalOrderCode, customerUid: auth.currentUser.uid, customerEmail: auth.currentUser.email || "", createdAt: serverTimestamp(), status: "Order placed" };
      const itemCount = Array.isArray(order.items) ? order.items.reduce((n, item) => n + (Number(item.quantity) || 0), 0) : 0;
      transaction.set(counterRef, { lastSequence: nextSequence, updatedAt: serverTimestamp() });
      transaction.set(orderRef, payload);
      transaction.set(trackingRef, {
        status: "Order Placed",
        total: Number(order.total) || 0,
        itemCount: Math.trunc(itemCount),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      transaction.set(requestRef, {
        customerUid: auth.currentUser.uid,
        orderId: orderRef.id,
        orderCode: finalOrderCode,
        createdAt: serverTimestamp()
      });
    });
    return { id: finalOrderId, orderCode: finalOrderCode };
  },
  async loadCustomerOrders() {
    if (!auth.currentUser) throw new Error("Please login first.");
    const q = query(collection(db, "orders"), where("customerUid", "==", auth.currentUser.uid), orderBy("createdAt", "desc"), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
  },
  async getCustomerOrder(id) {
    if (!auth.currentUser) throw new Error("Please login first.");
    const snap = await getDoc(doc(db, "orders", String(id)));
    if (!snap.exists() || snap.data().customerUid !== auth.currentUser.uid) return null;
    return { ...snap.data(), id: snap.id };
  },
  watchCustomerOrders(callback, onError) {
    if (!auth.currentUser) throw new Error("Please login first.");
    const q = query(collection(db, "orders"), where("customerUid", "==", auth.currentUser.uid), orderBy("createdAt", "desc"), limit(100));
    return onSnapshot(q, snap => callback(snap.docs.map(d => ({ ...d.data(), id: d.id }))), onError);
  },
  watchOrders(callback, onError) {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(100));
    return onSnapshot(q, snap => callback(snap.docs.map(d => ({ ...d.data(), id: d.id }))), onError);
  },
  async cancelCustomerOrder(id, cancellationReason) {
    if (!auth.currentUser) throw new Error("Please sign in to cancel this order.");
    const orderRef = doc(db, "orders", String(id));
    const reason = String(cancellationReason || "").trim();
    if (!reason) throw new Error("Please enter a reason for cancellation.");
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists() || snap.data().customerUid !== auth.currentUser.uid) throw new Error("Order not found.");
      const data = snap.data();
      const status = String(data.status || "").toLowerCase();
      if (["shipped", "delivered"].includes(status)) throw new Error("Can't cancel the order once order is shipped");
      if (["cancelled", "rejected"].includes(status)) throw new Error("This order can no longer be cancelled.");
      tx.update(orderRef, {
        status: "Cancelled",
        cancellationReason: reason,
        stockRestorePending: data.inventoryStatus === "deducted",
        updatedAt: serverTimestamp()
      });
    });
    return true;
  },
  async updateOrderStatus(id, status, rejectionReason = "") {
    const allowed = ["Order Confirmed", "Packed", "Shipped", "Delivered", "Rejected"];
    if (!allowed.includes(status)) throw new Error("Choose one of the available order statuses.");
    const orderId = String(id);
    const orderRef = doc(db, "orders", orderId);
    if (status === "Order Confirmed") {
      await runTransaction(db, async (tx) => {
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists()) throw new Error("Order not found.");
        const order = orderSnap.data();
        if (order.inventoryStatus === "deducted") {
          tx.update(orderRef, { status, updatedAt: serverTimestamp() });
          return;
        }
        if (["Cancelled", "Rejected"].includes(String(order.status || ""))) throw new Error("Cancelled or rejected orders cannot be accepted.");
        const items = (Array.isArray(order.items) ? order.items : []).map(i => ({
          productId: String(i.productId || i.id || ""),
          quantity: Math.max(0, Math.trunc(Number(i.quantity || i.qty || 0)))
        })).filter(i => i.productId && i.quantity > 0);
        if (!items.length) throw new Error("Order product IDs or quantities are missing.");
        const refs = items.map(i => doc(db, "products", i.productId));
        const snaps = [];
        for (const ref of refs) snaps.push(await tx.get(ref));
        for (let i = 0; i < items.length; i++) {
          if (!snaps[i].exists()) throw new Error("Product not found: " + items[i].productId);
          const stock = Math.max(0, Number(snaps[i].data().stockQuantity) || 0);
          if (stock < items[i].quantity) throw new Error("Insufficient stock for " + (items[i].productId));
        }
        for (let i = 0; i < items.length; i++) {
          const stock = Math.max(0, Number(snaps[i].data().stockQuantity) || 0);
          tx.update(refs[i], { stockQuantity: stock - items[i].quantity, updatedAt: serverTimestamp() });
        }
        tx.update(orderRef, { status, inventoryStatus: "deducted", stockRestorePending: false, updatedAt: serverTimestamp() });
      });
    } else if (status === "Rejected") {
      const reason = String(rejectionReason || "").trim();
      if (!reason) throw new Error("Please enter a reason for rejection.");
      await runTransaction(db, async (tx) => {
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists()) throw new Error("Order not found.");
        const order = orderSnap.data();
        const items = (Array.isArray(order.items) ? order.items : []).map(i => ({
          productId: String(i.productId || i.id || ""),
          quantity: Math.max(0, Math.trunc(Number(i.quantity || i.qty || 0)))
        })).filter(i => i.productId && i.quantity > 0);
        const shouldRestore = order.inventoryStatus === "deducted";
        const refs = shouldRestore ? items.map(i => doc(db, "products", i.productId)) : [];
        const snaps = [];
        for (const ref of refs) snaps.push(await tx.get(ref));
        for (let i = 0; i < refs.length; i++) {
          const stock = Math.max(0, Number(snaps[i].data()?.stockQuantity) || 0);
          tx.update(refs[i], { stockQuantity: stock + items[i].quantity, updatedAt: serverTimestamp() });
        }
        tx.update(orderRef, { status, rejectionReason: reason, inventoryStatus: shouldRestore ? "restored" : (order.inventoryStatus || "not-deducted"), stockRestorePending: false, updatedAt: serverTimestamp() });
      });
    } else {
      await updateDoc(orderRef, { status, updatedAt: serverTimestamp() });
    }
    try {
      const trackingRef = doc(db, "orderTracking", orderId);
      const trackingSnap = await getDoc(trackingRef);
      const trackingData = { status, updatedAt: serverTimestamp() };
      if (trackingSnap.exists()) await updateDoc(trackingRef, trackingData);
      else await setDoc(trackingRef, { ...trackingData, total: 0, itemCount: 0, createdAt: serverTimestamp() });
    } catch (trackingError) {
      console.warn("Order saved, but tracking sync could not be completed:", trackingError);
    }
  },
  async restoreCancelledOrderStock(id) {
    if (!auth.currentUser || (auth.currentUser.email || "").toLowerCase() !== ADMIN_EMAIL) throw new Error("Admin access required.");
    const orderRef = doc(db, "orders", String(id));
    await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) throw new Error("Order not found.");
      const order = orderSnap.data();
      if (String(order.status || "").toLowerCase() !== "cancelled") throw new Error("Only cancelled orders can be restored.");
      if (order.inventoryStatus === "restored" || order.stockRestorePending !== true) throw new Error("Stock is not pending restoration.");
      if (order.inventoryStatus !== "deducted") {
        tx.update(orderRef, { inventoryStatus: "restored", stockRestorePending: false, updatedAt: serverTimestamp() });
        return;
      }
      const items = (Array.isArray(order.items) ? order.items : []).map(i => ({
        productId: String(i.productId || i.id || ""),
        quantity: Math.max(0, Math.trunc(Number(i.quantity || i.qty || 0)))
      })).filter(i => i.productId && i.quantity > 0);
      const refs = items.map(i => doc(db, "products", i.productId));
      const snaps = [];
      for (const ref of refs) snaps.push(await tx.get(ref));
      for (let i = 0; i < refs.length; i++) {
        if (!snaps[i].exists()) throw new Error("Product not found: " + items[i].productId);
        const stock = Math.max(0, Number(snaps[i].data().stockQuantity) || 0);
        tx.update(refs[i], { stockQuantity: stock + items[i].quantity, updatedAt: serverTimestamp() });
      }
      tx.update(orderRef, { inventoryStatus: "restored", stockRestorePending: false, updatedAt: serverTimestamp() });
    });
  },
  async updateOrderTrackingDetails(id, courierServiceName, trackingId) {
    if (!auth.currentUser) throw new Error("Please sign in.");
    const courier = String(courierServiceName || "").trim();
    const tracking = String(trackingId || "").trim();
    if (!courier || !tracking) throw new Error("Enter courier service name and tracking ID.");
    await updateDoc(doc(db, "orders", String(id)), {
      courierServiceName: courier,
      trackingId: tracking,
      updatedAt: serverTimestamp()
    });
    return { courierServiceName: courier, trackingId: tracking };
  },
  async getOrderTracking(id) {
    const snap = await getDoc(doc(db, "orderTracking", String(id).trim()));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  }
};

window.dispatchEvent(new Event("apl-firebase-ready"));
