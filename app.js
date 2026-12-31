const defaultProducts=[
{id:1,name:"Wine Soft Silk Saree Gift Hamper",category:"Saree Hampers",price:2199,old:2599,tag:"Bestseller",image:"",desc:"A beautiful wine soft silk saree hamper with thoughtfully matched accessories, neatly arranged in a premium gift box."},
{id:2,name:"Royal Blue Premium Gift Hamper",category:"Saree Hampers",price:2299,old:2799,tag:"Popular",image:"",desc:"A royal blue saree presented in an elegant gift box, curated for a memorable celebration."},
{id:3,name:"Anniversary Love Gift Hamper",category:"Anniversary",price:2499,old:2999,tag:"Made with love",image:"",desc:"A romantic keepsake hamper for a special anniversary, finished with thoughtful details."},
{id:4,name:"Birthday Surprise Gift Hamper",category:"Birthday",price:1899,old:2299,tag:"Gift favourite",image:"",desc:"A delightful birthday gift hamper, beautifully packed and ready to surprise someone special."},
{id:5,name:"Wedding Special Saree Hamper",category:"Wedding",price:2999,old:3499,tag:"Wedding edit",image:"",desc:"A celebration-ready saree hamper for weddings and family occasions."},
{id:6,name:"Ivory Luxury Gift Hamper",category:"Custom Hampers",price:2699,old:3199,tag:"Premium",image:"",desc:"An elegant ivory gift box with a premium personalised touch."},
{id:7,name:"Bottle Green Saree Gift Hamper",category:"Saree Hampers",price:2199,old:2599,tag:"New arrival",image:"",desc:"A classic bottle green saree gift hamper, thoughtfully curated."},
{id:8,name:"Personalised Celebration Hamper",category:"Custom Hampers",price:1999,old:2499,tag:"Customisable",image:"",desc:"A thoughtful hamper curated for your chosen occasion."}
];
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let savedAddresses=[],selectedAddressId="",detailQuantity=1,productGalleryIndex=0;
let products=read("apl_products",defaultProducts).map(p=>({...p,image:p.image||(Array.isArray(p.images)?p.images[0]:"")||p.imageUrl||""})),cart=read("apl_cart",[]),wishlist=read("apl_wishlist",[]),orders=read("apl_orders",[]),activeCategory="All",selectedProduct=null,buyNowMode=false,checkoutAddress=null,filteredMin="",filteredMax="";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],money=n=>"₹"+Number(n).toLocaleString("en-IN");
function toast(s){let t=$("#toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2100)}
function saveAll(){write("apl_products",products);write("apl_cart",cart);write("apl_wishlist",wishlist);write("apl_orders",orders);updateCounts();saveCustomerShoppingState()}
function saveCustomerShoppingState(){
 const user=window.aplFirebase?.auth?.currentUser;
 if(!user||!window.aplFirebase?.saveShoppingState)return;
 window.aplFirebase.saveShoppingState({cart,wishlist,abandonedCheckout:abandonedCheckoutItems()})
  .catch(err=>console.warn("Customer shopping sync failed",err));
}
async function loadCustomerShoppingState(user){
 if(!user||!window.aplFirebase?.loadShoppingState)return;
 try{
  const state=await window.aplFirebase.loadShoppingState();
  cart=Array.isArray(state?.cart)?state.cart:[];
  wishlist=Array.isArray(state?.wishlist)?state.wishlist:[];
  write("apl_cart",cart);write("apl_wishlist",wishlist);
  write("apl_abandoned_checkout",Array.isArray(state?.abandonedCheckout)?state.abandonedCheckout:[]);
  updateCounts();renderHome();
  if(!$("#cartPage").classList.contains("hidden"))renderCart();
  if(!$("#wishlistPage").classList.contains("hidden"))renderWishlist();
 }catch(err){console.warn("Customer shopping state could not be loaded",err);renderHome()}
}
function updateCounts(){const c=cart.reduce((n,x)=>n+x.qty,0);$("#cartCount").textContent=c;$("#wishCount").textContent=wishlist.length;$("#bottomWishCount").textContent=wishlist.length;$("#bottomCartCount").textContent=c;$("#bottomWishCount").classList.toggle("zero-count",!wishlist.length);$("#bottomCartCount").classList.toggle("zero-count",!c);$("#cartPageCount").textContent=`(${c} items)`}
function productCard(p){
 const image=(Array.isArray(p.images)?p.images.find(x=>typeof x==="string"&&x.trim()):null)||p.image||p.imageUrl||"";
 const discount=p.old>p.price?Math.round((1-p.price/p.old)*100):0;
 const bought=productBoughtCount(p),inStock=Number(p.stockQuantity||0)>=1;
 return `<article class="product-card" data-product="${esc(p.id)}" role="button" tabindex="0"><div class="product-image">${image?`<img loading="lazy" src="${esc(image)}" alt="${esc(p.name||"AP Loomora gift hamper")}" onerror="this.style.display='none';this.nextElementSibling.hidden=false"><div class="product-placeholder" hidden>AP Loomora</div>`:`<div class="product-placeholder">AP Loomora</div>`}<button class="wish-btn" data-wish="${esc(p.id)}">${wishlist.some(id=>String(id)===String(p.id))?"♥":"♡"}</button></div><div class="product-info"><span class="stock-status ${inStock?"in-stock":"out-of-stock"}">${inStock?"In stock":"Out of stock"}</span><h3 data-product="${esc(p.id)}">${esc(p.name||"Gift hamper")}</h3><div class="product-price-line"><span class="price">${money(p.price)}</span><span class="mrp">${p.old?money(p.old):""}</span><span class="discount">${discount?discount+"% off":""}</span></div><p class="bought-count"><strong>${bought}+ bought</strong> <span>in past month</span></p></div></article>`;
}
function productBoughtCount(p){
 // Use the exact same value shown on product cards ("N+ bought in past month").
 return Math.max(0,Number(p?.boughtCount??20)||0);
}
function boughtRankedProducts(){
 return [...products].filter(p=>p.isLive!==false).sort((a,b)=>productBoughtCount(b)-productBoughtCount(a));
}
function homeCarouselCard(p){
 return productCard(p).replace('class="product-card"','class="product-card home-product-card"');
}
function abandonedCheckoutItems(){return read("apl_abandoned_checkout",[]).filter(x=>x&&x.id!=null);}
function rememberCheckoutItems(items){
 const previous=abandonedCheckoutItems(),now=Date.now(),next=[...previous];
 for(const item of items){const id=String(item.id);const old=next.find(x=>String(x.id)===id);if(old){old.updatedAt=now;old.qty=Number(item.qty)||1;}else next.push({id,qty:Number(item.qty)||1,updatedAt:now});}
 write("apl_abandoned_checkout",next.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,40));saveCustomerShoppingState();
}
function removePurchasedCheckoutItems(items){
 const purchased=new Set(items.map(x=>String(x.id)));
 write("apl_abandoned_checkout",abandonedCheckoutItems().filter(x=>!purchased.has(String(x.id))));saveCustomerShoppingState();
}
function renderHome(){
 const user=window.aplFirebase?.auth?.currentUser;
 // Carousel 1 is visible only to a signed-in customer with personal shopping history.
 // Its order is abandoned checkout, cart, then wishlist; no generic fallback is used.
 const hasCustomer = !!user;
 const abandoned=hasCustomer?abandonedCheckoutItems().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)):[];
 const customerCart=hasCustomer?cart:[];
 const customerWishlist=hasCustomer?wishlist:[];
 const priorityIds=[...abandoned.map(x=>x.id),...customerCart.map(x=>x.id),...customerWishlist];
 const prioritySeen=new Set();
 const personal=priorityIds.map(String).filter(id=>{
  if(prioritySeen.has(id))return false;
  prioritySeen.add(id);return true;
 }).map(id=>products.find(p=>String(p.id)===id)).filter(p=>p&&p.isLive!==false);
 const showPersonalCarousel=hasCustomer&&personal.length>0;
 const firstSection=$("#personalCarousel")?.closest(".home-section");
 if(firstSection)firstSection.classList.toggle("hidden",!showPersonalCarousel);
 if($("#personalCarousel"))$("#personalCarousel").innerHTML=showPersonalCarousel?personal.map(homeCarouselCard).join(""):"";

 // Category carousels use the same bought-count number shown on product cards.
 // One shared exclusion set prevents repeats across all five carousels.
 const ranked=boughtRankedProducts();
 const usedIds=new Set(showPersonalCarousel?personal.map(p=>String(p.id)):[]);
 const categoryRows=[
  {id:"birthdayCarousel",category:"birthday",empty:"Birthday hampers will appear here soon."},
  {id:"anniversaryCarousel",category:"anniversary",empty:"Anniversary hampers will appear here soon."},
  {id:"weddingCarousel",category:"wedding",empty:"Wedding hampers will appear here soon."},
  {id:"customCarousel",category:"custom",empty:"Custom hampers will appear here soon."}
 ];
 categoryRows.forEach(row=>{
  const items=ranked.filter(p=>{
   const id=String(p.id);
   if(usedIds.has(id)||categoryKey(p.category||p.collection)!==row.category)return false;
   usedIds.add(id);return true;
  }).slice(0,12);
  const el=$("#"+row.id);
  if(el)el.innerHTML=items.length?items.map(homeCarouselCard).join(""):`<div class="empty">${row.empty}</div>`;
 });
 updateCounts();
}
function categoryKey(value){
 const v=String(value||"").trim().toLowerCase().replace(/[_-]+/g," ").replace(/\s+/g," ");
 if(v.includes("custom"))return "custom";
 if(v.includes("birthday"))return "birthday";
 if(v.includes("anniversary"))return "anniversary";
 if(v.includes("wedding"))return "wedding";
 return v;
}
function renderListing(){let list=products.filter(p=>p.isLive!==false&&(activeCategory==="All"||categoryKey(p.category)===categoryKey(activeCategory))&&(!filteredMin||p.price>=+filteredMin)&&(!filteredMax||p.price<=+filteredMax));let q=$("#searchInput").value.trim().toLowerCase();if(q)list=list.filter(p=>(p.name+" "+p.category+" "+p.desc).toLowerCase().includes(q));let sort=$("#sortSelect").value;if(sort==="low")list.sort((a,b)=>a.price-b.price);if(sort==="high")list.sort((a,b)=>b.price-a.price);$("#listingGrid").innerHTML=list.map(productCard).join("")||'<div class="empty">No hampers found. Try changing your search.</div>';document.body.classList.toggle("search-results-view",!!q)}
function productReviews(p){return Array.isArray(p.reviews)?p.reviews:[]}
function reviewSummary(p){let r=productReviews(p);if(!r.length)return '☆ No ratings yet · Be the first to review';let avg=r.reduce((n,x)=>n+(+x.rating||0),0)/r.length;return `★ ${avg.toFixed(1)} · ${r.length} customer review${r.length===1?'':'s'}`}
function renderReviews(p){let reviews=productReviews(p),counts=[5,4,3,2,1].map(n=>({n,count:reviews.filter(r=>+r.rating===n).length})),avg=reviews.length?reviews.reduce((n,x)=>n+(+x.rating||0),0)/reviews.length:0;let el=$('#reviewsSection');el.innerHTML=`<div class="reviews-head"><div><small>REAL CUSTOMER FEEDBACK</small><h2>Customer Ratings & Reviews</h2><p>${esc(p.name)}</p></div><button class="outline-btn" id="closeReviews">Close</button></div>${reviews.length?`<div class="review-summary"><div class="review-average"><strong>${avg.toFixed(1)}</strong><span>★★★★★</span><small>${reviews.length} review${reviews.length===1?'':'s'}</small></div><div class="rating-bars">${counts.map(x=>`<div><span>${x.n} ★</span><div class="rating-track"><i style="width:${x.count/reviews.length*100}%"></i></div><small>${x.count}</small></div>`).join('')}</div></div><div class="review-list">${reviews.map(r=>`<article class="review-item"><div class="review-customer"><b>${esc(r.name||'Customer')}</b><span>${'★'.repeat(Math.max(0,Math.min(5,+r.rating||0)))}${'☆'.repeat(5-Math.max(0,Math.min(5,+r.rating||0)))}</span></div><small>${esc(r.date||'')}</small><p>${esc(r.text||'')}</p>${r.verified?'<em>✓ Verified Purchase</em>':''}</article>`).join('')}</div>`:`<div class="no-reviews"><div>☆</div><h3>No reviews yet</h3><p>Be the first customer to share your experience with this gift hamper.</p></div>`}`;el.classList.remove('hidden');el.scrollIntoView({behavior:'smooth',block:'start'})}
// Annual delivery holiday calendar. Update this list when the next year's
// official festival/public holiday dates are announced. Dates use YYYY-MM-DD.
const DELIVERY_HOLIDAYS={
 "2027":[
  "2027-01-01","2027-01-15","2027-01-16","2027-01-22","2027-01-26",
  "2027-03-10","2027-03-26","2027-04-07","2027-04-14","2027-04-19",
  "2027-05-01","2027-05-17","2027-06-15","2027-08-15","2027-08-25",
  "2027-09-04","2027-10-02","2027-10-08","2027-10-09","2027-10-28","2027-12-25"
 ]
};
function isDeliveryHoliday(date){
 const key=[date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
 return Object.values(DELIVERY_HOLIDAYS).some(days=>days.includes(key));
}
function workingDayDeliveryDate(days){
 const d=new Date();d.setHours(12,0,0,0);let count=0;
 while(count<days){d.setDate(d.getDate()+1);if(d.getDay()!==0&&!isDeliveryHoliday(d))count++;}
 return d.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"});
}
function deliveryDaysForAddress(a){
 if(!a)return null;
 const country=String(a.country||"India").trim().toLowerCase();
 if(country==="india"||country==="in"){
   const state=String(a.state||"").trim().toLowerCase().replace(/\s+/g," "),pin=String(a.pin||"").replace(/\D/g,"");return state==="tamil nadu"||(!state&&/^6[0-4]/.test(pin))?8:10;
 }
 return 15;
}
function updateProductDeliveryEstimate(){
 const guestBox=$("#guestDeliveryCheck");if(guestBox)guestBox.classList.toggle("hidden",!!window.aplFirebase?.auth?.currentUser);
 const el=$("#productDeliveryEstimate");if(!el)return;
 const address=selectedCheckoutAddress||savedAddresses.find(a=>a.id===selectedAddressId)||savedAddresses[0];
 const days=deliveryDaysForAddress(address);
 el.innerHTML=days?`<span class="delivery-estimate-label">FREE delivery</span> <strong>${workingDayDeliveryDate(days)}</strong><small>Estimated delivery based on your saved address</small>`:`<span class="delivery-estimate-label">Estimated delivery</span><small>Add a delivery address at checkout to see your estimated date.</small>`;
}
let selectedCheckoutAddress=null;
function renderProduct(id){
 const p=products.find(x=>String(x.id)===String(id));if(!p)return;
 selectedProduct=p.id;detailQuantity=1;
 const disc=p.old>p.price?Math.round((1-p.price/p.old)*100):0;
 const bought=Math.max(0,Number(p.boughtCount??20)||0);
 const stock=Math.max(0,Number(p.stockQuantity)||0),inStock=stock>=1;
 const gallery=[...(Array.isArray(p.images)?p.images:[]),p.image].filter((v,i,a)=>v&&a.indexOf(v)===i);
 const main=gallery[0]||"";
 productGalleryIndex=0;
 let related=products.filter(x=>String(x.id)!==String(p.id)&&x.category===p.category).slice(0,5);
 if(related.length<4)related=related.concat(products.filter(x=>String(x.id)!==String(p.id)&&!related.some(r=>String(r.id)===String(x.id))).slice(0,5-related.length));
 $("#productDetail").innerHTML=`<div class="detail-gallery-wrap"><div class="detail-gallery"><div class="thumbs">${gallery.map((src,i)=>`<button class="thumb ${i===0?'active':''}" data-gallery="${i}"><img src="${esc(src)}" alt="${esc(p.name)} view ${i+1}"></button>`).join("")}</div><div class="main-photo-wrap"><button type="button" class="gallery-arrow gallery-arrow-left" id="productGalleryPrev" aria-label="Previous image" ${gallery.length<2?"disabled":""}>‹</button><button class="main-photo" id="openProductImage" data-zoom="${esc(main)}" aria-label="Zoom product image">${main?`<img id="detailMainImage" src="${esc(main)}" alt="${esc(p.name)}">`:`<div class="product-placeholder">AP Loomora</div>`}<span class="zoom-hint">⌕ Tap to zoom</span></button><button type="button" class="gallery-arrow gallery-arrow-right" id="productGalleryNext" aria-label="Next image" ${gallery.length<2?"disabled":""}>›</button></div></div></div><div class="detail-info"><span class="stock-status ${inStock?'in-stock':'out-of-stock'}">${inStock?'In stock':'Out of stock'}</span><h1>${esc(p.name)}</h1><p class="bought-count detail-bought-count"><strong>${bought}+ bought</strong> <span>in past month</span></p><div class="big-price">${money(p.price)} ${p.old?`<span class="mrp">${money(p.old)}</span>`:""} ${disc?`<span class="discount">${disc}% off</span>`:""}</div><h3 class="detail-description-title">About this hamper</h3><p>${esc(p.desc||"A thoughtfully curated gift hamper from AP Loomora, beautifully packed for your special moments.")}</p>${String(p.category||"").trim().toLowerCase()==="custom"?`<p class="customisation-note"><strong>Note:</strong> For customisation kindly contact on WhatsApp <a href="https://wa.me/917708326877" target="_blank" rel="noopener">+91 7708326877</a> with your order ID.</p>`:""}<div id="productDeliveryEstimate" class="product-delivery-estimate"></div><div id="guestDeliveryCheck" class="guest-delivery-check"><div class="guest-delivery-head"><div><b>Check delivery estimate</b><small>Enter your 6-digit pincode to see the estimated delivery date.</small></div><button type="button" class="outline-btn" id="guestLoginBtn">Login / Create Account</button></div><div class="guest-pin-row"><input id="guestDeliveryPin" type="text" inputmode="numeric" maxlength="6" placeholder="Enter 6-digit pincode" aria-label="Delivery pincode"><button type="button" class="outline-btn guest-pin-check-btn" id="checkGuestPinBtn">Check</button></div><div id="guestDeliveryResult" aria-live="polite"></div></div><div class="detail-quantity"><label for="detailQty">Quantity</label><div class="qty-control"><button type="button" id="detailQtyMinus" ${!inStock?'disabled':''}>−</button><span id="detailQty">1</span><button type="button" id="detailQtyPlus" ${!inStock?'disabled':''}>+</button></div></div><div class="product-sticky-actions" id="productStickyActions"><button class="yellow-btn" id="detailAddBtn" ${!inStock?'disabled':''}>Add to Cart</button><button class="orange-btn" id="detailBuyBtn" ${!inStock?'disabled':''}>Buy Now</button></div><div class="highlights"><h3>Product highlights</h3><div class="highlight-grid"><div><small>Category</small>${esc(p.category)}</div><div><small>Brand</small>AP Loomora</div><div><small>Packaging</small>Premium gift box</div><div><small>Availability</small>${inStock?'In stock':'Out of stock'}</div></div></div><div class="highlights"><h3>Delivery & care</h3><p>Each hamper is carefully arranged and packed with attention to detail.</p></div></div>`;
 $("#relatedGrid").innerHTML=related.map(productCard).join("");
 updateProductDeliveryEstimate();
}

function setProductGalleryImage(index){
 const p=products.find(x=>String(x.id)===String(selectedProduct));
 const gallery=[...(Array.isArray(p?.images)?p.images:[]),p?.image].filter((v,i,a)=>v&&a.indexOf(v)===i);
 if(!gallery.length)return;
 productGalleryIndex=Math.max(0,Math.min(gallery.length-1,Number(index)||0));
 const src=gallery[productGalleryIndex],img=$("#detailMainImage"),zoom=$("#openProductImage");
 if(img){img.style.opacity="0.35";img.src=src;img.onload=()=>{img.style.opacity="1";};}
 if(zoom)zoom.dataset.zoom=src;
 $$("#productDetail .thumb").forEach((t,i)=>t.classList.toggle("active",i===productGalleryIndex));
 const prev=$("#productGalleryPrev"),next=$("#productGalleryNext");
 if(prev)prev.disabled=productGalleryIndex===0;
 if(next)next.disabled=productGalleryIndex===gallery.length-1;
}
function renderMyOrders(list){
 const el=$("#myOrdersList");
 if(!list.length){el.innerHTML='<div class="empty">No orders found in this account yet.</div>';return;}
 el.innerHTML=list.map(o=>`<button class="my-order-row" data-myorder="${esc(o.id)}"><span class="my-order-thumb">${o.items?.[0]?.image?`<img src="${esc(o.items[0].image)}">`:"🎁"}</span><span class="my-order-main"><b>Order #${esc(orderDisplayId(o))}</b><small>${esc(o.items?.map(x=>x.name).join(", ")||"Gift hamper")}</small><small>${esc(o.status==="Order Confirmed"?"Order Accepted":(o.status||"Order Placed"))} · ${money(o.total)}</small></span><span class="my-order-view">View details ›${orderStatus(o)==="Cancelled"?'<small class="my-order-terminal-status">Cancelled</small>':orderStatus(o)==="Rejected"?'<small class="my-order-terminal-status">Rejected</small>':""}</span></button>`).join("");
}
async function openMyOrder(id){
 const modal=$("#customerOrderDetailsModal"),out=$("#customerOrderDetailsContent");
 if(!modal||!out)return;
 modal.classList.remove("hidden");modal.setAttribute("aria-hidden","false");out.innerHTML='<p>Loading order details…</p>';
 try{
  const o=await window.aplFirebase.getCustomerOrder(id);
  if(!o){out.innerHTML='<p>Order not found in your account.</p>';return;}
  const raw=String(o.status||"Order Placed"),status=raw==="Order placed"?"Order Placed":raw==="Order Confirmed"?"Order Accepted":raw;
  const stages=["Order Placed","Order Accepted","Shipped"],current=status==="Delivered"||status==="Shipped"?2:status==="Packed"||status==="Processing"||status==="Order Accepted"||status==="Accepted"?1:0;
  const d=o.createdAt?.toDate?o.createdAt.toDate():new Date(o.createdAt||o.created||0);
  out.innerHTML=`<h2>Order Details</h2><p><b>Order ID:</b> ${esc(orderDisplayId(o))}</p><p><b>Order Date:</b> ${isNaN(d)?"":d.toLocaleString()}</p><p><b>Total:</b> ${money(o.total)}</p><h3>Products</h3>${(o.items||[]).map(x=>`<div class="my-order-product">${x.image?`<img src="${esc(x.image)}">`:"🎁"}<span><b>${esc(x.name)}</b><small>Qty: ${Number(x.quantity)||1} · ${money(x.price)} each</small></span></div>`).join("")}<h3>Order Status</h3><ol class="tracking-steps">${stages.map((s,i)=>`<li class="${i<=current?'done':''} ${i===current?'current':''}"><i>${i<current?'✓':i+1}</i><span>${s}</span></li>`).join("")}</ol>${status==="Rejected"?`<p class="tracking-error">This order was rejected. Please contact AP Loomora.</p>${o.rejectionReason?`<p><b>Reason for Rejection:</b> ${esc(o.rejectionReason)}</p>`:""}`:""}${status==="Cancelled"&&o.cancellationReason?`<p><b>Reason for Cancellation:</b> ${esc(o.cancellationReason)}</p>`:""}${status==="Shipped"||status==="Delivered"?`<div class="customer-tracking-info"><b>Courier Service:</b> ${esc(o.courierServiceName||"Updating")}<br><b>Tracking ID:</b> ${esc(o.trackingId||"Updating")}</div>`:""}<h3>Delivery Address</h3><p>${esc(o.address?.name||"")} · ${esc(o.address?.phone||"")}<br>${esc([o.address?.address,o.address?.city,o.address?.state,o.address?.pin,o.address?.country].filter(Boolean).join(", "))}</p><button type="button" class="customer-cancel-order" data-cancel-customer-order="${esc(o.id)}" ${["Delivered","Cancelled","Rejected"].includes(status)?"disabled":""}>Cancel Order</button>`;
 }catch(err){out.innerHTML='<p>Unable to load this order. Please try again.</p>';console.error(err)}
}
let productTouchStartX=0;document.addEventListener("touchstart",e=>{if(e.target.closest(".detail-gallery"))productTouchStartX=e.changedTouches[0].clientX;},{passive:true});document.addEventListener("touchend",e=>{if(!e.target.closest(".detail-gallery"))return;const dx=e.changedTouches[0].clientX-productTouchStartX;if(Math.abs(dx)<45)return;setProductGalleryImage(productGalleryIndex+(dx<0?1:-1));},{passive:true});
function updateCategoryNavigation(){
 const nav=$("#categoryNav"),links=$$(".category-links a"),indicator=$(".category-active-indicator");if(!nav||!indicator)return;
 let key=activeCategory==="All"?"home":activeCategory.toLowerCase();
 const active=links.find(a=>(a.dataset.category||"home").toLowerCase()===key) || (key==="saree hampers"?links[0]:null);
 links.forEach(a=>a.classList.toggle("active",a===active));
 if(active){const navRect=nav.getBoundingClientRect(),r=active.getBoundingClientRect();indicator.style.width=r.width+"px";indicator.style.transform=`translateX(${r.left-navRect.left+nav.scrollLeft}px)`;indicator.style.opacity="1";}else indicator.style.opacity="0";
}
function updateBottomNavigation(){
 const nav=$("#bottomNav"),indicator=$(".bottom-active-indicator"),active=nav?.querySelector("button.active");
 if(!nav||!indicator||!active)return;
 const label=active.querySelector("small");
 const left=active.offsetLeft+(active.offsetWidth-24)/2;
 const bottom=label ? Math.max(3,nav.clientHeight-(label.offsetTop+label.offsetHeight)-2) : 5;
 indicator.style.bottom=bottom+"px";
 indicator.style.transform=`translateX(${left}px)`;
 indicator.style.opacity="1";
}
function persistCurrentPage(page,replace=false){
 const params=new URLSearchParams();params.set("page",page);
 if(page==="product"&&selectedProduct!=null)params.set("id",String(selectedProduct));
 if(page==="listing"){params.set("category",activeCategory);const q=$("#searchInput")?.value?.trim();if(q)params.set("q",q);}
 if(page==="checkout"&&buyNowMode)params.set("mode","buy");
 const next="#"+params.toString();if(location.hash!==next){if(replace)history.replaceState({page},"",next);else history.pushState({page},"",next);}
}
function restoreCurrentPage(){
 const raw=location.hash.replace(/^#/,"");if(!raw)return "home";
 const params=new URLSearchParams(raw);const page=params.get("page");
 const allowed=["home","listing","product","cart","wishlist","account","login","checkout","codConfirm","prepaidConfirm","confirmation","tracking","myorders","addresses","admin"];
 if(!allowed.includes(page))return "home";
 if(page==="listing"){activeCategory=params.get("category")||"All";if($("#searchInput"))$("#searchInput").value=params.get("q")||"";}
 if(page==="product"){const id=params.get("id");if(id!=null){selectedProduct=id;if(products.some(p=>String(p.id)===String(id)))renderProduct(id);}}
 if(page==="checkout")buyNowMode=params.get("mode")==="buy";
 return page;
}
window.addEventListener("popstate",()=>{
 if(activePageForBack==="home"){
  const homeHash="#page=home";history.pushState({page:"home",homeGuard:true},"",homeHash);return;
 }
 const page=restoreCurrentPage();showPage(page,true);
});
let activePageForBack="home";
function showPage(page,restoring=false){
 const signedCustomer=!!window.aplFirebase?.auth?.currentUser;
 if(page==="login"&&signedCustomer)page="account";
 activePageForBack=page;
 document.body.classList.toggle("admin-view",page==="admin");
 document.body.classList.toggle("checkout-flow-view",["checkout","codConfirm","prepaidConfirm","confirmation"].includes(page));
 if(!restoring)persistCurrentPage(page);
 $$(".page").forEach(x=>x.classList.add("hidden"));let el=$("#"+page+"Page");if(el)el.classList.remove("hidden");
 const isSearch=page==="listing" && !!$("#searchInput").value.trim();document.body.classList.toggle("search-results-view",isSearch);
 document.body.classList.toggle("home-view",page==="home");if(page==="home")document.body.classList.remove("brand-scrolled");
 $$("#bottomNav button").forEach(x=>x.classList.remove("active"));
 let activeBottom=page==="wishlist"?"bottomWishlist":page==="cart"?"bottomCart":(["account","myorders","addresses","login"].includes(page)?"bottomAccount": "");if(["home","listing","product","checkout","codConfirm","confirmation","tracking"].includes(page))$("#bottomNav [data-page=home]")?.classList.add("active");if(activeBottom)$("#"+activeBottom)?.classList.add("active");updateCategoryNavigation();updateBottomNavigation();
 if(page==="wishlist")renderWishlist();if(page==="account")refreshCustomerPanel();if(page==="product")updateProductDeliveryEstimate();if(page==="listing")renderListing();if(page==="cart")renderCart();if(page==="checkout")renderCheckout();if(page==="home")renderHome();if(page==="admin")renderAdmin();if(page==="myorders")loadMyOrders();if(page==="addresses")loadSavedAddressesPage();
 const user=window.aplFirebase?.auth?.currentUser;
 window.scrollTo({top:0,behavior:"instant"});
}
function addCart(id,qty=1){const p=products.find(x=>String(x.id)===String(id));if(!p)return;const stock=Math.max(0,Number(p.stockQuantity)||0);if(stock<1){toast("This product is out of stock");return}let x=cart.find(a=>String(a.id)===String(id));const next=(x?.qty||0)+qty;if(next>stock){toast("Only "+stock+" item(s) available");return}if(x)x.qty=next;else cart.push({id,qty});saveAll();toast("Added to cart")}
function renderWishlist(){const el=$("#wishlistGrid");const saved=products.filter(p=>p.isLive!==false&&wishlist.some(id=>String(id)===String(p.id)));el.innerHTML=saved.length?saved.map(productCard).join(''):'<div class="empty">Your wishlist is empty. Tap the heart on a hamper to save it.</div>';updateCounts()}
function renderCart(){let total=0;$("#cartItems").innerHTML=cart.length?cart.map(x=>{let p=products.find(y=>String(y.id)===String(x.id));if(!p)return"";total+=p.price*x.qty;return `<div class="cart-row"><div class="cart-photo">${p.image?`<img src="${esc(p.image)}">`:"🎁"}</div><div><h3>${esc(p.name)}</h3><span class="price">${money(p.price)}</span><div class="qty-control"><button data-qty="${p.id}" data-delta="-1">−</button>${x.qty}<button data-qty="${p.id}" data-delta="1">+</button></div><div class="cart-row-actions"><button data-remove="${p.id}">Remove</button><button data-wish="${p.id}">♡ Wishlist</button><button data-buy="${p.id}">Buy Now</button></div></div><strong>${money(p.price*x.qty)}</strong></div>`}).join(""):'<div class="empty">Your cart is empty. Find a lovely hamper to get started.</div>';let shipping=total?0:0;$("#cartSummary").innerHTML=`<h3>Price details</h3><div class="summary-line"><span>Item total</span><b>${money(total)}</b></div><div class="summary-line"><span>Delivery</span><b>${shipping?"₹"+shipping:"FREE"}</b></div><div class="summary-line total"><span>Total amount</span><span>${money(total+shipping)}</span></div><button class="yellow-btn full-width" id="cartCheckout" ${!cart.length?"disabled":""}>Proceed to checkout</button><p class="secure-note">Delivery charges, if any, will be shown before order placement.</p>`;updateCounts()}
function cartTotal(){return cart.reduce((n,x)=>{let p=products.find(y=>String(y.id)===String(x.id));return n+(p?p.price*x.qty:0)},0)}
function beginCheckout(mode=false){buyNowMode=mode;selectedAddressId="";selectedCheckoutAddress=null;const checkoutItems=mode?[{id:selectedProduct,qty:detailQuantity}]:cart.map(x=>({...x}));rememberCheckoutItems(checkoutItems);showPage("checkout");renderCheckout()}
async function fillStateFromPostalCode(form){
 try{
  const country=form?.elements?.country?.value||"India",pin=form?.elements?.pin?.value?.trim()||"";
  if(country!=="India"||!/^\\d{6}$/.test(pin))return;
  const response=await fetch("https://api.postalpincode.in/pincode/"+encodeURIComponent(pin));
  const data=await response.json(),office=data?.[0]?.PostOffice?.[0];
  if(office?.State&&form.elements.state){form.elements.state.value=office.State;}
 }catch(err){/* Keep manual state entry available if the postal lookup is unavailable. */}
}
document.addEventListener("change",e=>{if(e.target?.name==="pin")fillStateFromPostalCode(e.target.form);});
function addressSummary(a){
 return `<div class="checkout-selected-address"><b>${esc(a.label||"Address")}</b><p>${esc(a.name||"")} · ${esc(a.phone||"")}<br>${esc(a.address||"")}, ${esc(a.city||"")}, ${esc(a.state||"")} ${esc(a.pin||"")}<br>${esc(a.country||"India")}</p><button type="button" class="link-btn" id="changeAddressBtn">Change</button></div>`;
}
function renderAddressChoices(){
 const box=$("#checkoutSavedAddress");if(!box)return;
 const choices=savedAddresses.map(a=>`<div class="address-choice"><div>${addressSummary(a).replace('id="changeAddressBtn"','')}</div><button type="button" class="yellow-btn" data-select-address="${esc(a.id)}">Deliver here</button></div>`).join("");
 box.innerHTML=`<div class="address-choice-panel"><h4>Choose delivery address</h4>${choices}<button type="button" class="outline-btn" id="addNewCheckoutAddress">+ Add new address</button></div>`;
}
function updatePaymentAvailability(){
 const country=String(selectedCheckoutAddress?.country||"India").trim().toLowerCase();
 const international=!(country==="india"||country==="in");
 const codLabel=$('input[name="payment"][value="cod"]')?.closest("label");
 if(codLabel)codLabel.classList.toggle("hidden",international);
 const onlineRadio=$('input[name="payment"][value="online"]');
 const codRadio=$('input[name="payment"][value="cod"]');
 if(international&&codRadio?.checked&&onlineRadio)onlineRadio.checked=true;
 const note=$(".payment-options")?.nextElementSibling;
 if(note&&international)note.textContent="Cash on Delivery is not available for international deliveries. Online payment is required.";
 else if(note)note.textContent="🔒 Your payment will be processed securely. Online payment activates after Razorpay setup.";
}
async function renderCheckout(){
 const guestCheck=$("#guestCheckoutLogin");
 if(guestCheck)guestCheck.classList.toggle("hidden",!!window.aplFirebase?.auth?.currentUser);
 let items=buyNowMode&&selectedProduct?[{id:selectedProduct,qty:detailQuantity}]:cart;
 try{savedAddresses=await window.aplFirebase.loadSavedAddresses();}catch(e){savedAddresses=[];}
 savedAddresses.sort((a,b)=>(Number(b.updatedAtClient)||b.updatedAt?.toMillis?.()||0)-(Number(a.updatedAtClient)||a.updatedAt?.toMillis?.()||0));
 if(!selectedAddressId&&savedAddresses.length)selectedAddressId=savedAddresses[0].id;
 selectedCheckoutAddress=savedAddresses.find(a=>String(a.id)===String(selectedAddressId))||null;
 updatePaymentAvailability();
 const box=$("#checkoutSavedAddress"),form=$("#addressForm");
 if(selectedCheckoutAddress){box.innerHTML=addressSummary(selectedCheckoutAddress);form.classList.add("hidden");}
 else if(savedAddresses.length){renderAddressChoices();form.classList.add("hidden");}
 else if(!window.aplFirebase?.auth?.currentUser){box.innerHTML='<p class="secure-note">Please login or create an account to add a delivery address.</p>';form.classList.add("hidden");}else{box.innerHTML='<p class="secure-note">No saved delivery address yet.</p><button type="button" class="yellow-btn" id="addNewCheckoutAddress">Add address</button>';form.classList.add("hidden");}
 let total=0;
 $("#checkoutItems").innerHTML=items.map(x=>{let p=products.find(y=>String(y.id)===String(x.id));if(!p)return"";const stock=Math.max(0,Number(p.stockQuantity)||0);const qty=Math.min(x.qty,stock);if(qty!==x.qty)x.qty=qty;total+=p.price*qty;return `<div class="checkout-item"><span><b class="checkout-product-name">${esc(p.name)}</b><small class="checkout-quantity-label">Quantity</small><div class="qty-control"><button type="button" data-checkout-qty="${p.id}" data-delta="-1" aria-label="Decrease quantity">−</button><strong>${qty}</strong><button type="button" data-checkout-qty="${p.id}" data-delta="1" aria-label="Increase quantity">+</button></div></span><b>${money(p.price*qty)}</b></div>`}).join("");
 const codSelected=$('input[name="payment"][value="cod"]')?.checked,codFee=codSelected?19:0;
 $("#checkoutTotal").innerHTML=`<h3>Price details</h3><div class="summary-line"><span>Product total</span><b>${money(total)}</b></div><div class="summary-line"><span>Delivery</span><b>FREE</b></div>${codFee?`<div class="summary-line"><span>COD handling fee</span><b>${money(codFee)}</b></div>`:""}<div class="summary-line total"><span>Payable</span><span>${money(total+codFee)}</span></div><div class="saving">Free delivery on this order</div>`;
}

async function checkGuestDeliveryPin(){
 const input=$("#guestDeliveryPin"),result=$("#guestDeliveryResult"),btn=$("#checkGuestPinBtn");
 const pin=String(input?.value||"").trim();
 if(!/^\d{6}$/.test(pin)){result.textContent="Please enter a valid 6-digit pincode.";return;}
 btn.disabled=true;btn.textContent="Checking…";result.textContent="";
 try{
   const response=await fetch("https://api.postalpincode.in/pincode/"+encodeURIComponent(pin));
   if(!response.ok)throw new Error("Postal lookup unavailable");
   const data=await response.json(),office=data?.[0]?.PostOffice?.[0];
   if(data?.[0]?.Status!=="Success"||!office?.State){result.textContent="This pincode was not found. Please check and try again.";return;}
   const state=String(office.State||"").trim(),district=String(office.District||"").trim();
   const address={country:"India",state,pin};
   const days=deliveryDaysForAddress(address);
   result.innerHTML=`<div class="guest-delivery-result-card"><b>Delivery available for ${esc(pin)}</b><span>${esc(district)}, ${esc(state)}</span><strong>Estimated delivery: ${workingDayDeliveryDate(days)}</strong><small>${days} working days (Sundays and listed festival/public holidays excluded)</small></div>`;
 }catch(err){
   result.textContent="Could not check this pincode right now. Please try again.";
 }finally{btn.disabled=false;btn.textContent="Check";}
}
let pendingCodOrder=null, codSubmissionInFlight=false;
async function placeOrder(){
 if(!selectedCheckoutAddress){toast("Please choose or add a delivery address");return;}
 checkoutAddress={...selectedCheckoutAddress};
 const method=$('input[name="payment"]:checked')?.value;
 const country=String(checkoutAddress.country||"India").trim().toLowerCase();
 if(method==="cod"&&!(country==="india"||country==="in")){toast("Cash on Delivery is not available outside India.");return;}
 const items=buyNowMode?[{id:selectedProduct,qty:detailQuantity}]:cart;
 if(!items.length){toast("Your cart is empty");return;}
 
 const detailedItems=[];
 for(const x of items){
   const p=products.find(y=>String(y.id)===String(x.id));
   if(!p||Number(p.stockQuantity||0)<x.qty){toast("Stock is not available for "+(p?.name||"a product"));return;}
   detailedItems.push({productId:String(x.id),name:p.name,price:Number(p.price),quantity:Number(x.qty),image:p.image||"",sku:p.sku||""});
 }
 const productTotal=detailedItems.reduce((n,x)=>n+x.price*x.quantity,0);
 const codFee=method==="cod"?19:0,total=productTotal+codFee;
 const now=new Date(),monthCode=["A","B","C","E","F","G","H","I","J","K","L","D"][now.getMonth()];
 const orderCode=`APL${String(now.getFullYear()).slice(-2)}${monthCode}${String(now.getDate()).padStart(2,"0")}`;
 pendingCodOrder={items:detailedItems,address:{...checkoutAddress},total,productTotal,codFee,method:method==="cod"?"Cash on Delivery":"Prepaid",status:"Order placed",created:now.toISOString(),orderCode,idempotencyKey:(globalThis.crypto?.randomUUID?.()||("apl-"+Date.now()+"-"+Math.random().toString(36).slice(2))),cartItems:items.map(x=>({...x})),buyNowMode};
 const details=`
   <div class="cod-confirm-items">${detailedItems.map(i=>`<div class="cod-confirm-item"><span class="cod-confirm-product"><b>${esc(i.name)}</b><small>Qty: ${i.quantity} × ${money(i.price)}</small></span><strong>${money(i.price*i.quantity)}</strong></div>`).join("")}</div>
   <div class="cod-confirm-payment"><div class="cod-confirm-total"><span>Product total</span><b>${money(productTotal)}</b></div>${codFee?`<div class="cod-confirm-total"><span>COD handling fee</span><b>${money(codFee)}</b></div>`:""}<div class="cod-confirm-total"><span>Payment method</span><b>${method==="cod"?"Cash on Delivery":"Prepaid (Razorpay)"}</b></div><div class="cod-confirm-total cod-confirm-grand"><span>${method==="cod"?"COD Amount":"Prepaid Amount"}</span><b>${money(total)}</b></div></div>
   <div class="cod-confirm-address"><b>Delivery address</b><p>${esc(checkoutAddress.name||"")} · ${esc(checkoutAddress.phone||"")}<br>${esc(checkoutAddress.address||"")}<br>${esc(checkoutAddress.city||"")}, ${esc(checkoutAddress.state||"")} ${esc(checkoutAddress.pin||"")}<br>${esc(checkoutAddress.country||"India")}</p></div>`;
 if(method==="cod"){$("#codConfirmDetails").innerHTML=details;showPage("codConfirm");}
 else{$("#prepaidConfirmDetails").innerHTML=details;showPage("prepaidConfirm");}
}
async function confirmCodOrder(){
 if(!pendingCodOrder){toast("Please review your order first.");return;}
 if(codSubmissionInFlight)return;
 codSubmissionInFlight=true;
 const btn=$("#confirmCodOrderBtn"),backBtn=$("#cancelCodConfirm"),startedAt=Date.now();
 codSubmissionInFlight=true;
 btn.disabled=true;backBtn.disabled=true;
 btn.textContent="Processing order…";
 backBtn.textContent="Please wait…";
 try{
   if(!window.aplFirebase?.createOrder)throw new Error("Order service is not ready. Refresh and try again.");
   const {cartItems,buyNowMode:wasBuyNow,...firebaseOrder}=pendingCodOrder;
   const [savedOrder]=await Promise.all([
     window.aplFirebase.createOrder(firebaseOrder),
     new Promise(resolve=>setTimeout(resolve,Math.max(0,2000-(Date.now()-startedAt))))
   ]);
   const order={...pendingCodOrder,id:savedOrder.id,orderCode:savedOrder.orderCode};
   orders.unshift(order);
   removePurchasedCheckoutItems(cartItems);
   if(!wasBuyNow)cart=[];
   saveAll();
   $("#confirmationTitle").textContent="Order placed successfully!";
   $("#confirmationText").textContent="Your Cash on Delivery order has been submitted.";
   $("#confirmationDetails").innerHTML=`
     <b>Order ID: ${esc(order.orderCode||order.id)}</b>
     <div class="placed-order-items"><h3>Order Items</h3>
       ${order.items.map(item=>`<div class="placed-order-item"><span><b>${esc(item.name)}</b><small>Quantity: ${Number(item.quantity)||1}</small></span><strong>${money((Number(item.price)||0)*(Number(item.quantity)||1))}</strong></div>`).join("")}
     </div>
     <p>Payment: Cash on Delivery</p>
     <p>Product total: ${money(order.productTotal??(order.total-19))}</p>
     <p>COD handling fee: ${money(order.codFee??19)}</p>
     <p>Total: ${money(order.total)}</p>
     <p>Deliver to: ${esc(order.address.name)}, ${esc(order.address.city)} – ${esc(order.address.pin)}</p>`;
   pendingCodOrder=null;
   btn.disabled=false;backBtn.disabled=false;btn.textContent="Confirm COD Order";backBtn.textContent="Go back";codSubmissionInFlight=false;
   showPage("confirmation");
   const successKey=order.orderCode||order.id;
   playOrderSuccessAnimation(successKey);playOrderSuccessChime(successKey);
 }catch(err){console.error("COD order save failed",err);showOrderSaveError(err);}
 finally{
   if(pendingCodOrder){
     codSubmissionInFlight=false;btn.disabled=false;backBtn.disabled=false;
     btn.textContent="Confirm COD Order";backBtn.textContent="Go back";
   }
 }
}

let prepaidSubmissionInFlight=false;
async function confirmPrepaidOrder(){
 if(!pendingCodOrder||pendingCodOrder.method!=="Prepaid"){toast("Please review your prepaid order first.");return;}
 if(prepaidSubmissionInFlight)return;
 const btn=$("#confirmPrepaidOrderBtn"),back=$("#cancelPrepaidConfirm");
 const key=window.AP_LOOMORA_RAZORPAY_KEY_ID,createUrl=window.AP_LOOMORA_RAZORPAY_CREATE_ORDER_URL,verifyUrl=window.AP_LOOMORA_RAZORPAY_VERIFY_URL;
 if(!key||!createUrl||!verifyUrl){toast("Razorpay setup is required. Add the Key ID and secure Create Order / Verify URLs before accepting prepaid payments.");return;}
 if(!window.Razorpay){toast("Razorpay checkout could not load. Please try again.");return;}
 prepaidSubmissionInFlight=true;btn.disabled=true;back.disabled=true;btn.textContent="Opening secure payment…";
 try{
  const response=await fetch(createUrl,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({amount:Math.round(pendingCodOrder.total*100),currency:"INR",receipt:pendingCodOrder.orderCode})});
  if(!response.ok)throw new Error("Could not create Razorpay order.");
  const gatewayOrder=await response.json();if(!gatewayOrder.id)throw new Error("Invalid Razorpay order response.");
  const options={key,order_id:gatewayOrder.id,amount:gatewayOrder.amount||Math.round(pendingCodOrder.total*100),currency:gatewayOrder.currency||"INR",name:"AP Loomora",description:"Prepaid gift hamper order",prefill:{name:pendingCodOrder.address.name||"",email:pendingCodOrder.address.email||"",contact:pendingCodOrder.address.phone||""},theme:{color:"#218b50"},handler:async payment=>{
   try{
    const vr=await fetch(verifyUrl,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({razorpay_order_id:payment.razorpay_order_id,razorpay_payment_id:payment.razorpay_payment_id,razorpay_signature:payment.razorpay_signature})});
    const verified=await vr.json();if(!vr.ok||verified.verified!==true)throw new Error("Payment verification failed. Contact AP Loomora before retrying.");
    const orderPayload={...pendingCodOrder,status:"Paid",payment:"Prepaid",razorpayPaymentId:payment.razorpay_payment_id,razorpayOrderId:payment.razorpay_order_id};
    const {cartItems,buyNowMode:wasBuyNow,...firebaseOrder}=orderPayload;
    const saved=await window.aplFirebase.createOrder(firebaseOrder);
    const order={...orderPayload,id:saved.id,orderCode:saved.orderCode};orders.unshift(order);removePurchasedCheckoutItems(cartItems);if(!wasBuyNow)cart=[];saveAll();
    $("#confirmationTitle").textContent="Order placed successfully!";$("#confirmationText").textContent="Your prepaid payment was successful.";
    $("#confirmationDetails").innerHTML=`<b>Order ID: ${esc(order.orderCode||order.id)}</b><div class="placed-order-items"><h3>Order Items</h3>${order.items.map(i=>`<div class="placed-order-item"><span><b>${esc(i.name)}</b><small>Quantity: ${i.quantity}</small></span><strong>${money(i.price*i.quantity)}</strong></div>`).join("")}</div><p>Payment: Prepaid (Razorpay)</p><p>Total: ${money(order.total)}</p><p>Deliver to: ${esc(order.address.name)}, ${esc(order.address.city)} – ${esc(order.address.pin)}</p>`;
    pendingCodOrder=null;showPage("confirmation");const successKey=order.orderCode||order.id;playOrderSuccessAnimation(successKey);playOrderSuccessChime(successKey);
   }catch(err){console.error(err);toast(err.message||"Could not verify payment.");}
   finally{prepaidSubmissionInFlight=false;btn.disabled=false;back.disabled=false;btn.textContent="Confirm Prepaid Order";}
  }};
  const rz=new window.Razorpay(options);rz.on("payment.failed",failure=>{toast(failure.error?.description||"Payment failed. Please try again.");});rz.open();
  btn.textContent="Complete payment in Razorpay";
 }catch(err){toast(err.message||"Unable to start payment.");prepaidSubmissionInFlight=false;btn.disabled=false;back.disabled=false;btn.textContent="Confirm Prepaid Order";}
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
let adminCustomersCache=[];
function adminTab(name){const ids={inventory:"adminInventory",newlisting:"adminNewListing",orders:"adminOrdersPane",payments:"adminPaymentsPane",customers:"adminCustomersPane"};if(!ids[name])return;Object.values(ids).forEach(id=>{const pane=$("#"+id);if(pane)pane.classList.add("hidden")});const activePane=$("#"+ids[name]);if(activePane)activePane.classList.remove("hidden");$$(".admin-tab").forEach(b=>b.classList.toggle("active",b.dataset.adminTab===name));if(name==="orders")renderAdminOrders();if(name==="payments")renderAdminPayments();if(name==="customers")loadAdminCustomers();if(name==="inventory")renderAdminProducts();}
function renderAdmin(){
 const ok=!!window.aplFirebase?.auth?.currentUser && (window.aplFirebase.auth.currentUser.email||"").toLowerCase()==="aploomora@gmail.com";
 $("#adminLogin").classList.toggle("hidden",ok);$("#adminPanel").classList.toggle("hidden",!ok);
 if(!ok)return;
 renderAdminProducts();renderAdminOrders();
} 
function renderAdminProducts(){
 const q=($("#inventorySearch")?.value||"").toLowerCase(),cat=$("#inventoryCategory")?.value||"All";
 const list=products.filter(p=>(cat==="All"||categoryKey(p.category)===categoryKey(cat))&&String(p.name||"").toLowerCase().includes(q));
 $("#totalProductsCount").textContent=products.length;
 $("#adminProducts").innerHTML=`<div class="inventory-table-wrap"><table class="admin-table inventory-table"><thead><tr><th>S.No.</th><th>Product Name</th><th>SKU</th><th>Stock</th><th>Listing</th><th>Actions</th></tr></thead><tbody>${list.map((p,index)=>`<tr><td>${index+1}</td><td><b>${esc(p.name)}</b><small class="inventory-subline">${Number(p.stockQuantity)>=1?"In stock":"Out of stock"} · <strong class="${p.isLive===false?"listing-off":"listing-live"}">${p.isLive===false?"Off":"Live"}</strong></small></td><td>${esc(p.sku||"—")}</td><td><div class="inventory-stock-cell"><input class="inventory-stock-input" type="number" min="0" value="${Math.max(0,Number(p.stockQuantity)||0)}" data-stock="${esc(p.id)}" aria-label="Stock quantity"><button data-save-stock="${esc(p.id)}">Update</button></div></td><td><button class="inventory-live-toggle ${p.isLive===false?"is-off":"is-on"}" data-live="${esc(p.id)}" data-live-value="${p.isLive===false?"0":"1"}">${p.isLive===false?"Turn on":"Turn off"}</button></td><td><details class="inventory-more"><summary aria-label="More actions">⋮</summary><div><button data-edit="${esc(p.id)}">Edit</button><button data-delete="${esc(p.id)}">Delete</button></div></details></td></tr>`).join("")||'<tr><td colspan="6">No products found.</td></tr>'}</tbody></table></div>`;
}
function orderStatus(o){const s=String(o.status||"Order placed").toLowerCase();if(s.includes("cancel"))return "Cancelled";if(s.includes("reject"))return "Rejected";if(s.includes("ship"))return "Shipped";if(s.includes("pack"))return "Packed";if(s.includes("confirm")||s.includes("accept"))return "Accepted";return "New Order";}
function isCodOrder(o){return String(o.method||"").toLowerCase().includes("cash")||String(o.method||"").toLowerCase()==="cod";}
function orderDisplayId(o){return o.orderCode||o.orderNumber||o.id;}
function localDateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function filteredAdminOrders(){
 let from=$("#orderDateFrom")?.value||"",to=$("#orderDateTo")?.value||"";const preset=$("#orderDatePreset")?.value||"All";if(preset!=="Custom Date Range"){const now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),now.getDate());if(preset==="Today"){from=localDateKey(start);to=from;}else if(preset==="This Week"){const day=(start.getDay()+6)%7;const weekStart=new Date(start);weekStart.setDate(start.getDate()-day);from=localDateKey(weekStart);to=localDateKey(start);}else if(preset==="This Month"){from=localDateKey(new Date(now.getFullYear(),now.getMonth(),1));to=localDateKey(new Date(now.getFullYear(),now.getMonth()+1,0));}else if(preset==="Last 6 Months"){from=localDateKey(new Date(now.getFullYear(),now.getMonth()-5,1));to=localDateKey(start);}else{from="";to="";}}const cat=$("#orderCategoryFilter")?.value||"All",state=($("#orderStateFilter")?.value||"").toLowerCase(),pay=$("#orderPaymentFilter")?.value||"All";
 return orders.filter(o=>{
  const d=o.createdAt?.toDate?o.createdAt.toDate():new Date(o.createdAt||o.created||0),ds=isNaN(d)?"":localDateKey(d);
  const category=(o.items||[]).map(i=>i.category||products.find(p=>String(p.id)===String(i.id))?.category||"").join(" ").toLowerCase();
  return(!from||ds>=from)&&(!to||ds<=to)&&(cat==="All"||category.includes(cat.toLowerCase()))&&(!state||String(o.address?.state||"").toLowerCase().includes(state))&&(pay==="All"||(pay==="COD"&&isCodOrder(o))||(pay==="Prepaid"&&!isCodOrder(o)));
 });
}
function orderDetailsMarkup(o){
 const d=o.createdAt?.toDate?o.createdAt.toDate():new Date(o.createdAt||o.created||0);
 const address=o.address||{};
 return `<div class="order-detail-content"><h2>Order Details</h2><p><b>Order ID:</b> ${esc(orderDisplayId(o))}</p><p><b>Customer:</b> ${esc(address.name||o.customerName||"Not recorded")}</p><p><b>Email:</b> ${esc(o.customerEmail||"Not recorded")}</p><p><b>Phone:</b> ${esc(address.phone||"Not recorded")}</p><p><b>Delivery Address:</b> ${esc([address.address,address.city,address.state,address.pin,address.country].filter(Boolean).join(", ")||"Not recorded")}</p><p><b>Order Date:</b> ${isNaN(d)?"Not recorded":d.toLocaleString()}</p><p><b>Payment Type:</b> ${esc(o.method||"Not recorded")}</p><p><b>Payment Status:</b> ${esc(o.paymentStatus||o.payment_status||o.payment?.status||"Not recorded")}</p><p><b>Payment ID:</b> ${esc(o.razorpayPaymentId||o.payment?.razorpayPaymentId||"Not recorded")}</p><p><b>Order Status:</b> ${esc(o.status==="Order Confirmed"?"Order Accepted":(o.status||"Order Placed"))}</p><h3>Products</h3>${(o.items||[]).map(i=>{const p=products.find(x=>String(x.id)===String(i.id)||String(x.sku||"")===String(i.sku||""));return `<div class="my-order-product">${i.image?`<img src="${esc(i.image)}" alt="">`:""}<span><b>${esc(i.name||"Gift hamper")}</b><small>SKU: ${esc(i.sku||p?.sku||"—")} · Qty: ${Number(i.quantity)||1} · Unit: ${money(i.price||p?.price||0)}</small><small>Line total: ${money((Number(i.price)||Number(p?.price)||0)*(Number(i.quantity)||1))}</small></span></div>`}).join("")}<p><b>Product Total:</b> ${money(o.productTotal??o.total)}</p><p><b>COD Fee:</b> ${money(o.codFee||0)}</p><p><b>Total:</b> ${money(o.total)}</p>${o.cancellationReason?`<p><b>Reason for Cancellation:</b> ${esc(o.cancellationReason)}</p>`:""}${o.rejectionReason?`<p><b>Reason for Rejection:</b> ${esc(o.rejectionReason)}</p>`:""}${o.courierServiceName||o.trackingId||o.trackingUrl?`<p><b>Courier Service:</b> ${esc(o.courierServiceName||"Not recorded")}<br><b>Tracking ID:</b> ${esc(o.trackingId||"Not recorded")}${o.trackingUrl?`<br><b>Tracking URL:</b> <a href="${esc(o.trackingUrl)}" target="_blank" rel="noopener">Open tracking</a>`:""}</p>`:""}<button type="button" class="yellow-btn" id="closeOrderDetails">Close</button></div>`;
}
function openTrackingDetails(id){
 const o=orders.find(x=>String(x.id)===String(id));if(!o)return;
 const form=$("#trackingDetailsForm");form.elements.orderId.value=o.id;
 form.elements.courierServiceName.value=o.courierServiceName||"";
 form.elements.trackingId.value=o.trackingId||"";
 $("#trackingDetailsModal").classList.remove("hidden");
}
async function openOrderDetails(id){
 const key=String(id);
 let o=orders.find(x=>String(x.id)===key||String(x.orderCode||"")===key||String(orderDisplayId(x))===key);
 if(!o){o=orders.find(x=>String(x.id||"").endsWith(key)||String(orderDisplayId(x)).endsWith(key));}
 if(!o){toast("Order details not found. Please refresh Admin Orders.");return;}
 let modal=$("#orderDetailsModal");
 if(!modal){modal=document.createElement("div");modal.id="orderDetailsModal";modal.className="modal-overlay hidden";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label","Full order details");document.body.appendChild(modal);}
 modal.innerHTML=`<div class="modal-card admin-full-order-modal"><button type="button" class="modal-close" id="closeOrderDetails" aria-label="Close">×</button>${orderDetailsMarkup(o)}</div>`;
 modal.classList.remove("hidden");
}
async function downloadShippingLabel(id){
 const o=orders.find(x=>String(x.id)===String(id));if(!o)return;
 const a=o.address||{},from="AP Loomora, 3/114, Main road, Kallimedu (PO), Indian Bank Opposite, Nagapattinam (DT), Pincode: 614809, Phone: 7708326877";
 const to=[a.name,[a.address,a.city,a.state,a.pin,a.country].filter(Boolean).join(", "),"Phone: "+(a.phone||"")].filter(Boolean).join("\\n");
 const sku=(o.items||[]).map(i=>i.sku||products.find(p=>String(p.id)===String(i.id))?.sku||"—").join(", ");
 const orderId=orderDisplayId(o),payment=isCodOrder(o)?"COD":"PREPAID";
 const JsPDF=window.jspdf?.jsPDF;
 if(!JsPDF){toast("PDF library unavailable. Please refresh and try again.");return;}
 const pdf=new JsPDF({orientation:"landscape",unit:"mm",format:"a4"});
 const W=297,H=210,L=12,T=10,R=285,B=200;
 pdf.setDrawColor(15);pdf.setLineWidth(.8);pdf.rect(L,T,R-L,B-T);
 const x1=46,x2=245,yHead=46,yTitle=61,yFooter=181;
 pdf.line(x1,T,x1,yHead);pdf.line(x2,T,x2,yHead);pdf.line(L,yHead,R,yHead);
 pdf.line(L,yTitle,R,yTitle);pdf.line(148.5,yHead,148.5,yTitle);
 pdf.line(148.5,yTitle,148.5,yFooter);pdf.line(L,yFooter,R,yFooter);pdf.line(148.5,yFooter,148.5,B);
 pdf.setFont("helvetica","bold");pdf.setFontSize(21);pdf.text("AP Loomora",145.5,24,{align:"center"});
 pdf.setFontSize(12);pdf.text("(Premium Saree Gift Hampers)",145.5,33,{align:"center"});
 pdf.setFontSize(22);pdf.text(payment,265,29,{align:"center"});
 pdf.setFontSize(16);pdf.text("From",79,yHead-5,{align:"center"});pdf.text("To",216,yHead-5,{align:"center"});
 pdf.setFontSize(13);pdf.setFont("helvetica","bold");
 const fromLines=pdf.splitTextToSize(from,122),toLines=pdf.splitTextToSize(to,122);
 pdf.text(fromLines,18,76,{lineHeightFactor:1.35});
 pdf.text(toLines,155,76,{lineHeightFactor:1.35});
 pdf.setFontSize(13);pdf.setFont("helvetica","bold");
 pdf.text("Order ID: "+String(orderId),80,192,{align:"center"});
 pdf.text("SKU: "+String(sku),216,192,{align:"center"});
 try{
  const img=new Image();img.src=new URL("assets/ap-loomora-logo.png",location.href).href;
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;});
  const canvas=document.createElement("canvas");canvas.width=img.naturalWidth||img.width;canvas.height=img.naturalHeight||img.height;
  canvas.getContext("2d").drawImage(img,0,0);pdf.addImage(canvas.toDataURL("image/png"),"PNG",16,14,26,27);
 }catch(e){console.warn("Shipping label logo could not be loaded",e);}
 const safeId=String(orderId).replace(/[^a-z0-9_-]/gi,"_");
 pdf.save("AP_Loomora_Shipping_Label_"+safeId+".pdf");
}
function uniqueAdminOrders(source=orders){
 const seenIds=new Set(),seenCodes=new Set(),result=[];
 for(const o of source){
  const id=String(o.id||"");
  const code=String(orderDisplayId(o)||"");
  if((id&&seenIds.has(id))||(code&&seenCodes.has(code)))continue;
  if(id)seenIds.add(id);if(code)seenCodes.add(code);
  result.push(o);
 }
 return result;
}
let activeAdminOrderStatus=(()=>{try{const saved=localStorage.getItem("aploomoraAdminOrderStatus");return ["New Order","Accepted","Packed","Shipped","Cancelled","Rejected"].includes(saved)?saved:"New Order";}catch(_){return "New Order";}})();
function renderAdminOrders(){
 const filtered=uniqueAdminOrders(filteredAdminOrders());
 $("#totalOrdersCount").textContent=filtered.length;
 $("#codOrdersCount").textContent=filtered.filter(isCodOrder).length;
 $("#prepaidOrdersCount").textContent=filtered.filter(o=>!isCodOrder(o)).length;
 const statuses=["New Order","Accepted","Packed","Shipped","Cancelled","Rejected"];
 const tabs=$("#adminOrderStatusTabs");
 if(tabs){tabs.innerHTML=statuses.map(status=>`<button type="button" class="admin-order-status-tab ${activeAdminOrderStatus===status?'active':''}" data-order-status-tab="${status}">${status} <span>${filtered.filter(o=>orderStatus(o)===status).length}</span></button>`).join("");}
 const rows=$("#adminOrdersTableBody");
 if(rows){
  const visible=filtered.filter(o=>orderStatus(o)===activeAdminOrderStatus);
  rows.innerHTML=visible.map(o=>{
   const d=o.createdAt?.toDate?o.createdAt.toDate():new Date(o.createdAt||o.created||0);
   const item=(o.items||[])[0]||{}, product=products.find(p=>String(p.id)===String(item.id)||String(p.sku||"")===String(item.sku||""));
   const img=item.image||product?.image||product?.images?.[0]||"";
   const productText=(o.items||[]).map(i=>`${esc(i.name||"Gift hamper")} × ${Number(i.quantity)||1}`).join(", ");
   let actions="";
   if(activeAdminOrderStatus==="New Order") actions=`<button data-order-action="accept" data-order-id="${esc(o.id)}">Accept</button><button data-order-action="reject" data-order-id="${esc(o.id)}">Reject</button>`;
   else if(activeAdminOrderStatus==="Accepted") actions=`<button data-order-action="pack" data-order-id="${esc(o.id)}">Mark as Packed</button>`;
   else if(activeAdminOrderStatus==="Packed") actions=`<button data-order-action="ship" data-order-id="${esc(o.id)}">Mark as Shipped</button><button data-label-order="${esc(o.id)}">Shipping Label</button>`;
   else if(activeAdminOrderStatus==="Shipped") actions=`<button data-update-tracking="${esc(o.id)}">Update Tracking Details</button><button data-label-order="${esc(o.id)}">Shipping Label</button>`;
   else if(activeAdminOrderStatus==="Cancelled" && o.stockRestorePending) actions=`<button data-restore-cancelled-stock="${esc(o.id)}">Restore Stock</button><small class="stock-restore-pending">Stock Restore Pending</small>`;
   else actions=`<button class="order-id-link" data-order-detail="${esc(o.id)}">View Details</button>`;
   return `<tr><td>${isNaN(d)?"":esc(d.toLocaleDateString())}<small class="admin-date-time">${isNaN(d)?"":esc(d.toLocaleTimeString())}</small></td><td><button class="order-id-link" data-order-detail="${esc(o.id)}">${esc(orderDisplayId(o))}</button><small>${esc(o.address?.name||o.customerName||"Buyer")}</small></td><td>${img?`<img class="admin-order-product-image" src="${esc(img)}" alt="${esc(item.name||"Product")}">`:"—"}</td><td><b>${productText||"Gift hamper"}</b><small>SKU: ${(o.items||[]).map(i=>esc(i.sku||products.find(p=>String(p.id)===String(i.id))?.sku||"—")).join(", ")}</small><small>Qty: ${(o.items||[]).reduce((n,i)=>n+(Number(i.quantity)||1),0)} · Total: ${money(o.total)}</small></td><td>${isCodOrder(o)?"COD":"Prepaid"}</td><td class="admin-order-actions">${actions}</td></tr>`;
  }).join("")||`<tr><td colspan="6" class="admin-empty">No ${esc(activeAdminOrderStatus)} orders</td></tr>`;
 }

}
function downloadFilteredOrdersCSV(){
 const rows=[["Order ID","Order Date","Customer","Phone","Products","Payment Type","Status","Total","Courier","Tracking ID"]];
 filteredAdminOrders().forEach(o=>{
  const d=o.createdAt?.toDate?o.createdAt.toDate():new Date(o.createdAt||o.created||0);
  rows.push([orderDisplayId(o),isNaN(d)?"":d.toLocaleString(),o.address?.name||o.customerName||"",o.address?.phone||"", (o.items||[]).map(i=>`${i.name} x ${i.quantity||1}`).join("; "),o.method||"",o.status||"",o.total||0,o.courierServiceName||"",o.trackingId||""]);
 });
 downloadCSV("ap-loomora-filtered-orders.csv",rows);
}
function renderAdminPayments(){
 let from=$("#paymentDateFrom")?.value||"",to=$("#paymentDateTo")?.value||"";
 const preset=$("#paymentDatePreset")?.value||"This Month",now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 if($("#paymentDateFrom"))$("#paymentDateFrom").disabled=preset!=="Custom Date Range";
 if($("#paymentDateTo"))$("#paymentDateTo").disabled=preset!=="Custom Date Range";
 if(preset!=="Custom"){
  if(preset==="Today"){from=localDateKey(today);to=from;}
  else if(preset==="This Week"){const day=(today.getDay()+6)%7,start=new Date(today);start.setDate(today.getDate()-day);from=localDateKey(start);to=localDateKey(today);}
  else if(preset==="This Month"){from=localDateKey(new Date(today.getFullYear(),today.getMonth(),1));to=localDateKey(today);}
  else if(preset==="This Year"){from=localDateKey(new Date(today.getFullYear(),0,1));to=localDateKey(today);}
  else if(preset==="Last 6 Months"){from=localDateKey(new Date(today.getFullYear(),today.getMonth()-5,1));to=localDateKey(today);}
  else{from="";to="";}
 }
 const id=($("#paymentOrderFilter")?.value||"").toLowerCase(),type=$("#paymentTypeFilter")?.value||"All";
 const list=orders.filter(o=>{
  const d=o.createdAt?.toDate?o.createdAt.toDate():new Date(o.createdAt||o.created||0),ds=isNaN(d)?"":localDateKey(d);
  return (!from||ds>=from)&&(!to||ds<=to)&&String(orderDisplayId(o)).toLowerCase().includes(id)&&(type==="All"||(type==="COD"&&isCodOrder(o))||(type==="Prepaid"&&!isCodOrder(o)));
 });
 $("#paymentTotalSales").textContent=money(list.reduce((sum,o)=>sum+(Number(o.total)||0),0));
 $("#adminPaymentsRows").innerHTML=list.map(o=>{const d=o.createdAt?.toDate?o.createdAt.toDate():new Date(o.createdAt||o.created||0);return `<tr><td>${isNaN(d)?"":d.toLocaleDateString()}</td><td><button class="order-id-link" data-order-detail="${esc(o.id)}">${esc(orderDisplayId(o))}</button></td><td>${esc(o.method||"Not recorded")}</td><td>${money(o.total)}</td></tr>`}).join("")||'<tr><td colspan="4">No payment records.</td></tr>';
}
function downloadFilteredPaymentsCSV(){
 let from=$("#paymentDateFrom")?.value||"",to=$("#paymentDateTo")?.value||"";const preset=$("#paymentDatePreset")?.value||"This Month",now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 if(preset!=="Custom Date Range"){if(preset==="Today"){from=localDateKey(today);to=from;}else if(preset==="This Week"){const day=(today.getDay()+6)%7,start=new Date(today);start.setDate(today.getDate()-day);from=localDateKey(start);to=localDateKey(today);}else if(preset==="This Month"){from=localDateKey(new Date(today.getFullYear(),today.getMonth(),1));to=localDateKey(today);}else if(preset==="Last 6 Months"){from=localDateKey(new Date(today.getFullYear(),today.getMonth()-5,1));to=localDateKey(today);}}
 const id=($("#paymentOrderFilter")?.value||"").toLowerCase(),type=$("#paymentTypeFilter")?.value||"All";const list=orders.filter(o=>{const d=o.createdAt?.toDate?o.createdAt.toDate():new Date(o.createdAt||o.created||0),ds=isNaN(d)?"":localDateKey(d);return(!from||ds>=from)&&(!to||ds<=to)&&String(orderDisplayId(o)).toLowerCase().includes(id)&&(type==="All"||(type==="COD"&&isCodOrder(o))||(type==="Prepaid"&&!isCodOrder(o)));});
 const rows=[["Date","Order ID","Payment Type","Amount","Status"]];list.forEach(o=>{const d=o.createdAt?.toDate?o.createdAt.toDate():new Date(o.createdAt||o.created||0);rows.push([isNaN(d)?"":d.toLocaleDateString(),orderDisplayId(o),o.method||"",o.total||0,o.status||""]);});downloadCSV("ap-loomora-filtered-payments.csv",rows);
}
async function loadAdminCustomers(){try{adminCustomersCache=await window.aplFirebase.loadAdminCustomers();}catch(e){adminCustomersCache=[];toast("Customer data could not be loaded: "+e.message);}}
function downloadCustomerExport(){
 const from=$("#customerDateFrom").value,to=$("#customerDateTo").value,kind=$("#customerExportType").value;
 const rows=customerRows().filter(c=>{
  const d=c.createdAt?.toDate?c.createdAt.toDate():new Date(c.createdAt||c.created||0);
  const ds=isNaN(d)?"":localDateKey(d);
  return (!from||ds>=from)&&(!to||ds<=to);
 });
 const output=[["Email","Mobile"]];const seen=new Set();
 rows.forEach(c=>{const email=String(c.email||"").trim().toLowerCase(),phone=String(c.phone||"").replace(/\\s+/g,"");const key=(kind==="email"?email:kind==="phone"?phone:email+"|"+phone);if((kind!=="phone"&&!email)||(kind!=="email"&&!phone)||seen.has(key))return;seen.add(key);output.push([kind==="phone"?"":email,kind==="email"?"":phone]);});
 downloadCSV("ap-loomora-customer-data.csv",output);
}
function downloadCSV(filename,rows){const csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);}
function downloadOrderLabels(){const rows=[["Order ID","To Name","To Phone","To Address","From Address","Product Name"]];filteredAdminOrders().forEach(o=>(o.items||[]).forEach(i=>rows.push([o.id,o.address?.name,o.address?.phone,[o.address?.address,o.address?.city,o.address?.state,o.address?.pin,o.address?.country].filter(Boolean).join(", "),"AP Loomora, 7708326877, aploomora@gmail.com",i.name])));downloadCSV("ap-loomora-shipping-labels.csv",rows);}
function resetProduct(){let f=$("#productForm");f.reset();editingGallery=[];f.elements.id.value="";$("#productFormTitle").textContent="Add gift hamper";$("#productImagePreview").innerHTML="<span>Product photo preview</span>";$("#productImageFile").value=""}
let editingGallery=[];
function showImagePreview(src){editingGallery=Array.isArray(src)?[...src]:(src?[src]:[]);renderImagePreview();}
function renderImagePreview(){const el=$("#productImagePreview");el.innerHTML=editingGallery.length?editingGallery.map((u,i)=>`<div class="upload-thumb" draggable="true" data-gallery-index="${i}"><img src="${esc(u)}" alt="Product photo ${i+1}"><small>${i===0?"Main image":"Image "+(i+1)}</small><button type="button" data-gallery-left="${i}" ${i===0?"disabled":""} aria-label="Move image left">←</button><button type="button" data-gallery-right="${i}" ${i===editingGallery.length-1?"disabled":""} aria-label="Move image right">→</button><button type="button" data-gallery-remove="${i}" aria-label="Remove image">×</button></div>`).join(""):"<span>Product photo preview</span>";}
function compressImage(file){return new Promise((resolve,reject)=>{let reader=new FileReader();reader.onerror=reject;reader.onload=()=>{let img=new Image();img.onerror=reject;img.onload=()=>{let scale=Math.min(1,1000/Math.max(img.width,img.height)),canvas=document.createElement("canvas");canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL("image/jpeg",.76))};img.src=reader.result};reader.readAsDataURL(file)})}
function goCategory(c){activeCategory=categoryKey(c)==="custom"?"Custom":c;showPage("listing");updateCategoryNavigation()}
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches(".product-card[data-product]")){e.preventDefault();const id=e.target.dataset.product;if(products.some(p=>String(p.id)===String(id))){renderProduct(id);showPage("product");}else toast("Product details are not available");}});
let galleryTouchX=null;document.addEventListener("touchstart",e=>{if(e.target.closest(".detail-gallery"))galleryTouchX=e.changedTouches[0].clientX;},{passive:true});document.addEventListener("touchend",e=>{if(galleryTouchX===null||!e.target.closest(".detail-gallery"))return;const dx=e.changedTouches[0].clientX-galleryTouchX;galleryTouchX=null;if(Math.abs(dx)<35)return;const p=products.find(x=>String(x.id)===String(selectedProduct));const imgs=[...(Array.isArray(p?.images)?p.images:[]),p?.image].filter((v,i,a)=>v&&a.indexOf(v)===i);const current=imgs.indexOf($("#detailMainImage")?.src);const next=Math.max(0,Math.min(imgs.length-1,current+(dx<0?1:-1)));if(imgs[next]){$("#detailMainImage").src=imgs[next];$("#openProductImage").dataset.zoom=imgs[next];$$('.thumb').forEach((t,i)=>t.classList.toggle('active',i===next));}},{passive:true});
document.addEventListener("keydown",e=>{if(e.key==="Escape") $("#orderDetailsModal")?.classList.add("hidden");});
document.addEventListener("click",async e=>{
 if(e.target?.id==="orderDetailsModal"){e.target.classList.add("hidden");return;}const adminButton=e.target.closest(".admin-tab");if(adminButton){e.preventDefault();const tab=adminButton.dataset.adminTab;if(tab==="newlisting")resetProduct();adminTab(tab);return;}const galleryRemove=e.target.closest("[data-gallery-remove]");if(galleryRemove){editingGallery.splice(Number(galleryRemove.dataset.galleryRemove),1);renderImagePreview();return;}
 const galleryLeft=e.target.closest("[data-gallery-left]");if(galleryLeft){const i=Number(galleryLeft.dataset.galleryLeft);if(i>0){[editingGallery[i-1],editingGallery[i]]=[editingGallery[i],editingGallery[i-1]];renderImagePreview();}return;}
 const galleryRight=e.target.closest("[data-gallery-right]");if(galleryRight){const i=Number(galleryRight.dataset.galleryRight);if(i<editingGallery.length-1){[editingGallery[i+1],editingGallery[i]]=[editingGallery[i],editingGallery[i+1]];renderImagePreview();}return;}
 let b=e.target.closest("button,[data-page],[data-product]");if(!b)return;if(b.dataset.page){e.preventDefault();if(b.dataset.page==="home")activeCategory="All";if(b.dataset.category){activeCategory=b.dataset.category;$("#searchInput").value="";}else if(b.dataset.page==="listing")activeCategory="All";showPage(b.dataset.page);return}if(b.dataset.category){goCategory(b.dataset.category);return}if(b.dataset.product){const productId=b.dataset.product;if(!products.some(x=>String(x.id)===String(productId))){toast("Product details are not available");return}renderProduct(productId);showPage("product");return}if(b.dataset.openReviews){let rp=products.find(x=>String(x.id)===String(b.dataset.openReviews));if(rp){if(selectedProduct!==rp.id){renderProduct(rp.id);showPage("product")}renderReviews(rp)}return}if(b.id==="closeReviews"){ $("#reviewsSection").classList.add("hidden");return}if(b.id==="productGalleryPrev"){setProductGalleryImage(productGalleryIndex-1);return}if(b.id==="productGalleryNext"){setProductGalleryImage(productGalleryIndex+1);return}if(b.dataset.orderStatusTab){activeAdminOrderStatus=b.dataset.orderStatusTab;try{localStorage.setItem("aploomoraAdminOrderStatus",activeAdminOrderStatus);}catch(_){}renderAdminOrders();return}if(b.dataset.gallery!==undefined){let p=products.find(x=>String(x.id)===String(selectedProduct));let imgs=[...(Array.isArray(p?.images)?p.images:[]),p?.image].filter((v,i,a)=>v&&a.indexOf(v)===i);let src=imgs[+b.dataset.gallery];if(src)setProductGalleryImage(+b.dataset.gallery);return}if(b.dataset.zoom){$("#lightboxImage").src=b.dataset.zoom;$("#imageLightbox").classList.remove("hidden");return}if(b.id==="closeLightbox"||b.id==="imageLightbox"){ $("#imageLightbox").classList.add("hidden");return}if(b.dataset.add){addCart(b.dataset.add);return}if(b.dataset.buy){selectedProduct=b.dataset.buy;beginCheckout(true);return}if(b.dataset.wish){const product=products.find(x=>String(x.id)===String(b.dataset.wish));const id=product?product.id:b.dataset.wish;wishlist=wishlist.some(x=>String(x)===String(id))?wishlist.filter(x=>String(x)!==String(id)):[...wishlist,id];saveAll();renderHome();renderListing();renderWishlist();toast("Wishlist updated");return}if(b.id==="cartBtn"||b.id==="bottomCart"){showPage("cart");return}if(b.id==="bottomWishlist"||b.id==="wishlistBtn"){showPage("wishlist");return}if(b.id==="accountBtn"||b.id==="desktopAccountBtn"||b.id==="bottomAccount"){showPage("account");return}if(b.dataset.myorder){openMyOrder(b.dataset.myorder);return}if(b.id==="backMyOrders"){showPage("myorders");return}if(b.id==="searchBtn"){activeCategory="All";showPage("listing");return}if(b.id==="cartCheckout"){beginCheckout(false);return}if(b.id==="changeAddressBtn"){renderAddressChoices();return}if(b.id==="addNewCheckoutAddress"){selectedAddressId="";selectedCheckoutAddress=null;$("#addressForm").reset();$("#addressForm").classList.remove("hidden");return}if(b.dataset.selectAddress){selectedAddressId=b.dataset.selectAddress;renderCheckout();updatePaymentAvailability();updateProductDeliveryEstimate();return}if(b.id==="detailQtyMinus"||b.id==="detailQtyPlus"){const currentProduct=products.find(x=>String(x.id)===String(selectedProduct));const maxStock=Math.max(0,Number(currentProduct?.stockQuantity)||0);detailQuantity=Math.max(1,Math.min(maxStock||1,detailQuantity+(b.id==="detailQtyPlus"?1:-1)));$("#detailQty").textContent=detailQuantity;return}
if(b.id==="detailAddBtn"){addCart(selectedProduct,detailQuantity);return}
if(b.id==="detailBuyBtn"){const p=products.find(x=>String(x.id)===String(selectedProduct));if(!p||Number(p.stockQuantity||0)<detailQuantity){toast("Selected quantity is not available");return}selectedCheckoutAddress=null;buyNowMode=true;beginCheckout(true);return}
if(b.dataset.checkoutQty){let items=buyNowMode?[{id:selectedProduct,qty:detailQuantity}]:cart;let x=items.find(y=>String(y.id)===String(b.dataset.checkoutQty));if(x){const p=products.find(z=>String(z.id)===String(x.id));x.qty=Math.max(1,Math.min(Number(p?.stockQuantity)||1,x.qty+(+b.dataset.delta)));if(buyNowMode)detailQuantity=x.qty;else{cart=items;saveAll();}}renderCheckout();return}
if(b.dataset.deleteAddress){window.aplFirebase.deleteAddress(b.dataset.deleteAddress).then(refreshCustomerPanel).then(()=>renderCheckout());return}
if(b.dataset.editAddress){const a=savedAddresses.find(x=>x.id===b.dataset.editAddress);if(a){showPage("checkout");selectedAddressId=a.id;renderCheckout().then(()=>{Object.entries(a).forEach(([k,v])=>{if($("#addressForm").elements[k])$("#addressForm").elements[k].value=v;});});}return}
if(b.dataset.qty){let x=cart.find(y=>String(y.id)===String(b.dataset.qty));x.qty+=+b.dataset.delta;if(x.qty<=0)cart=cart.filter(y=>y.id!==x.id);saveAll();renderCart();return}if(b.dataset.remove){cart=cart.filter(x=>String(x.id)!==String(b.dataset.remove));saveAll();renderCart();return}if(b.id==="placeOrderBtn"){placeOrder();return}
 if(b.id==="confirmPrepaidOrderBtn"){confirmPrepaidOrder();return}
 if(b.id==="cancelPrepaidConfirm"){showPage("checkout");return}
 if(b.id==="cancelCodConfirm"){showPage("checkout");return}
 if(b.id==="confirmCodOrderBtn"){confirmCodOrder();return}if(b.id==="adminExit"){showPage("home");return}if(b.id==="adminLoginBtn"){adminSignIn();return}if(b.id==="resetProductForm"){resetProduct();return}if(b.dataset.edit){let p=products.find(x=>String(x.id)===String(b.dataset.edit));if(!p){toast("Product not found");return}let f=$("#productForm");Object.entries(p).forEach(([k,v])=>{if(f.elements[k]&&k!=="isLive")f.elements[k].value=v});if(f.elements.isLive)f.elements.isLive.checked=p.isLive!==false;if(f.elements.imageUrl)f.elements.imageUrl.value=(p.image||"").startsWith("http")?p.image:"";showImagePreview((Array.isArray(p.images)&&p.images.length)?p.images:p.image);$("#productImageFile").value="";$("#productFormTitle").textContent="Edit gift hamper";adminTab("newlisting");window.scrollTo({top:0,behavior:"smooth"});return}if(b.dataset.delete){if(confirm("Delete this product?")){const id=b.dataset.delete;const btn=b;btn.disabled=true;try{if(!window.aplFirebase?.deleteProduct)throw new Error("Firebase is not connected");await window.aplFirebase.deleteProduct(id);products=products.filter(x=>String(x.id)!==String(id));saveAll();renderAdmin();toast("Product deleted successfully");}catch(err){toast("Delete failed: "+(err.message||"Please try again"));}finally{btn.disabled=false;}}return}});
$("#searchBtn").onclick=()=>{activeCategory="All";showPage("listing")};$("#searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")$("#searchBtn").click()});
$("#sortSelect").onchange=renderListing;
$("#addressForm").onsubmit=async e=>{
 e.preventDefault();const address=Object.fromEntries(new FormData(e.target).entries());
 try{selectedAddressId=await window.aplFirebase.saveAddress(address,selectedAddressId||undefined);savedAddresses=await window.aplFirebase.loadSavedAddresses();savedAddresses.sort((a,b)=>(Number(b.updatedAtClient)||b.updatedAt?.toMillis?.()||0)-(Number(a.updatedAtClient)||a.updatedAt?.toMillis?.()||0));selectedCheckoutAddress=savedAddresses.find(a=>a.id===selectedAddressId)||savedAddresses[0]||null;updatePaymentAvailability();e.target.reset();e.target.classList.add("hidden");toast("Address saved to your account.");renderCheckout();updateProductDeliveryEstimate();}
 catch(err){toast("Please sign in to save this address.");showPage("login");}
};
async function loadSavedAddressesPage(){
 const list=$("#savedAddressesPageList");if(!list)return;
 if(!window.aplFirebase?.auth?.currentUser){list.innerHTML='<p>Please sign in to view saved addresses.</p><button class="yellow-btn" data-page="login">Login / Create Account</button>';return;}
 list.innerHTML="<p>Loading saved addresses…</p>";
 try{savedAddresses=await window.aplFirebase.loadSavedAddresses();savedAddresses.sort((a,b)=>(Number(b.updatedAtClient)||b.updatedAt?.toMillis?.()||0)-(Number(a.updatedAtClient)||a.updatedAt?.toMillis?.()||0));list.innerHTML=savedAddresses.length?savedAddresses.map(a=>`<div class="saved-address-row"><b>${esc(a.label||"Address")}</b><p>${esc(a.name||"")}, ${esc(a.phone||"")}<br>${esc(a.address||"")}, ${esc(a.city||"")}, ${esc(a.state||"")} ${esc(a.pin||"")}<br>${esc(a.country||"India")}</p><button class="outline-btn" data-address-edit="${esc(a.id)}">Edit</button><button class="outline-btn" data-address-delete="${esc(a.id)}">Delete</button></div>`).join(""):'<p>No saved addresses yet.</p>';}
 catch(err){list.innerHTML='<p>Could not load addresses: '+esc(err.message)+'</p>';}
}
function fillAddressForm(form,address={}){form.reset();Object.entries(address).forEach(([k,v])=>{if(form.elements[k])form.elements[k].value=v;});form.classList.remove("hidden");}
$("#addAddressPageBtn").onclick=()=>{editingAddressId="";$("#addressManageTitle").textContent="Add new address";fillAddressForm($("#addressManageForm"));};
let editingAddressId="";
$("#cancelAddressEdit").onclick=()=>$("#addressManageForm").classList.add("hidden");
$("#addressManageForm").onsubmit=async e=>{e.preventDefault();try{const address=Object.fromEntries(new FormData(e.target).entries());const id=await window.aplFirebase.saveAddress(address,editingAddressId||undefined);editingAddressId=id;toast("Address saved.");e.target.classList.add("hidden");await loadSavedAddressesPage();}catch(err){toast("Please sign in to save addresses.");}};
async function loadMyOrders(){
 const list=$("#myOrdersList");$("#myOrderDetail").classList.add("hidden");
 if(!window.aplFirebase?.auth?.currentUser){list.innerHTML='<div class="empty">Please <button class="link-btn" data-page="login">login</button> to view your orders.</div>';return;}
 list.innerHTML='<p>Loading your orders…</p>';
 try{const data=await window.aplFirebase.loadCustomerOrders();renderMyOrders(data)}catch(err){list.innerHTML='<p>Could not load orders: '+esc(err.message)+'</p>'}
}
let authReturnPage="account";
function showOrderSaveError(err){
 const modal=$("#orderErrorModal"),message=$("#orderErrorMessage");
 const raw=String(err?.message||"Please try again.");
 if(message)message.textContent=raw.includes("Missing or insufficient permissions")
  ?"Firebase blocked the order save. Publish the updated Firestore rules included in FIRESTORE_RULES_CUSTOMER_ORDERS.txt, then try again. Your order has not been placed."
  :"Your order has not been placed. "+raw;
 if(modal){modal.classList.remove("hidden");modal.setAttribute("aria-hidden","false");}
}
function showAuthConfirmation(message){
 const modal=$("#authConfirmationModal");if(!modal)return;
 $("#authConfirmationMessage").textContent=message;
 modal.classList.remove("hidden");modal.setAttribute("aria-hidden","false");
}
function closeAuthConfirmation(){
 const modal=$("#authConfirmationModal");if(modal){modal.classList.add("hidden");modal.setAttribute("aria-hidden","true");}
 const destination=authReturnPage||"account";
 showPage(destination,true);
 persistCurrentPage(destination,true);
}
function playOrderSuccessChime(orderKey){
 const key="apl_order_success_sound_"+String(orderKey||"latest");
 try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,"1");}catch(e){}
 try{
  const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
  const ctx=new Ctx();if(ctx.state==="suspended")ctx.resume().catch(()=>{});const now=ctx.currentTime;
  [[659.25,0,0.42],[783.99,0.28,0.48],[987.77,0.62,0.62],[1318.51,1.02,0.9]].forEach(([freq,start,duration])=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain();
   osc.type="sine";osc.frequency.setValueAtTime(freq,now+start);
   gain.gain.setValueAtTime(0.0001,now+start);
   gain.gain.exponentialRampToValueAtTime(0.11,now+start+0.035);
   gain.gain.exponentialRampToValueAtTime(0.0001,now+start+duration);
   osc.connect(gain);gain.connect(ctx.destination);osc.start(now+start);osc.stop(now+start+duration+0.02);
  });
  setTimeout(()=>ctx.close().catch(()=>{}),2600);
 }catch(e){console.warn("Success chime unavailable",e);}
}
function playOrderSuccessAnimation(orderKey){
 const icon=$(".success-icon");if(!icon)return;
 const key="apl_order_success_motion_"+String(orderKey||"latest");
 let played=false;try{played=!!sessionStorage.getItem(key);if(!played)sessionStorage.setItem(key,"1");}catch(e){}
 icon.classList.toggle("success-motion-done",played);
 if(!played){icon.classList.remove("success-motion");void icon.offsetWidth;icon.classList.add("success-motion");}
}
$("#authConfirmationBack")?.addEventListener("click",closeAuthConfirmation);
$("#customerAuthForm").onsubmit=async e=>{
 e.preventDefault();const email=$("#customerEmail").value.trim(),password=$("#customerPassword").value;
 try{await window.aplFirebase.loginCustomer(email,password);$("#customerAuthMessage").textContent="Login successful.";refreshCustomerPanel();showAuthConfirmation("Logged in successfully");}
 catch(err){$("#customerAuthMessage").textContent=err.message}
};
$("#customerRegisterBtn").onclick=async()=>{
 const email=$("#customerEmail").value.trim(),password=$("#customerPassword").value;
 if(!email||password.length<6){$("#customerAuthMessage").textContent="Enter email and password (minimum 6 characters).";return}
 try{await window.aplFirebase.registerCustomer(email,password);$("#customerAuthMessage").textContent="Account created successfully.";refreshCustomerPanel();showAuthConfirmation("Account created successfully");}
 catch(err){$("#customerAuthMessage").textContent=err.message}
};
async function refreshCustomerPanel(){
 const u=window.aplFirebase?.auth?.currentUser;
 const yes=!!u;
 const identity=$("#customerIdentity");
 if(identity)identity.textContent=yes?(u.displayName||u.email?.split("@")[0]||"Customer"):"";
 const action=$("#accountBottomAction");
 if(action){action.textContent=yes?"Logout":"Login / Create Account";action.dataset.action=yes?"logout":"login";action.classList.toggle("hidden",false);}
 if(yes){
   try{savedAddresses=await window.aplFirebase.loadSavedAddresses();savedAddresses.sort((a,b)=>(Number(b.updatedAtClient)||b.updatedAt?.toMillis?.()||0)-(Number(a.updatedAtClient)||a.updatedAt?.toMillis?.()||0));selectedCheckoutAddress=savedAddresses.find(a=>String(a.id)===String(selectedAddressId))||savedAddresses[0]||null;}catch(e){}
   if(!$("#loginPage").classList.contains("hidden"))showPage("account");
 }else{
   if(identity)identity.textContent="";
 }
 updateProductDeliveryEstimate();
}
document.addEventListener("change",e=>{if(e.target.matches('input[name="payment"]'))renderCheckout();});
document.addEventListener("click",e=>{
 const orderErrorClose=e.target.closest("#orderErrorClose");
 if(orderErrorClose){e.preventDefault();$("#orderErrorModal")?.classList.add("hidden");$("#orderErrorModal")?.setAttribute("aria-hidden","true");return;}
 const authBack=e.target.closest("#authConfirmationBack");
 if(authBack){e.preventDefault();e.stopImmediatePropagation();closeAuthConfirmation();return;}
 if(e.target.closest("#guestLoginBtn")||e.target.closest("#checkoutGuestLoginBtn")){authReturnPage=$("#checkoutPage")&&!$("#checkoutPage").classList.contains("hidden")?"checkout":"product";showPage("login");}
 if(e.target.closest("#checkGuestPinBtn"))checkGuestDeliveryPin();
});
document.addEventListener("keydown",e=>{if(e.target?.id==="guestDeliveryPin"&&e.key==="Enter"){e.preventDefault();checkGuestDeliveryPin();}});
$("#accountBottomAction").onclick=async()=>{if($("#accountBottomAction").dataset.action==="logout"){authReturnPage="account";await window.aplFirebase.signOut();refreshCustomerPanel();showAuthConfirmation("Logged out successfully");}else{authReturnPage="account";showPage("login");}};
document.addEventListener("keydown",e=>{if(e.key==="Escape") $("#orderDetailsModal")?.classList.add("hidden");});
document.addEventListener("click",async e=>{
 if(e.target?.id==="orderDetailsModal"){e.target.classList.add("hidden");return;}
 const edit=e.target.closest("[data-address-edit]"),del=e.target.closest("[data-address-delete]");
 if(edit){const a=savedAddresses.find(x=>String(x.id)===String(edit.dataset.addressEdit));if(a){editingAddressId=a.id;$("#addressManageTitle").textContent="Edit saved address";fillAddressForm($("#addressManageForm"),a);$("#addressManageForm").scrollIntoView({behavior:"smooth",block:"center"});}}
 if(del){if(confirm("Delete this saved address?")){await window.aplFirebase.deleteAddress(del.dataset.addressDelete);await loadSavedAddressesPage();}}
});
$("#adminOrdersPane")?.addEventListener("change",async e=>{
 if(e.target.id==="orderDatePreset"){const custom=e.target.value==="Custom Date Range";["orderDateFrom","orderDateTo"].forEach(id=>{const el=$("#"+id);if(el){el.disabled=!custom;if(!custom)el.value="";}});renderAdminOrders();return;}
 const sel=e.target.closest("[data-status-select]");if(!sel)return;
 try{await window.aplFirebase.updateOrderStatus(sel.dataset.statusSelect,sel.value);toast("Order status updated");}
 catch(err){toast("Update failed: "+err.message)}
});

// Admin navigation, product gallery ordering, exports and order workflow

$("#inventorySearch")?.addEventListener("input",renderAdminProducts);$("#inventoryCategory")?.addEventListener("change",renderAdminProducts);
["orderDatePreset","orderDateFrom","orderDateTo","orderCategoryFilter","orderStateFilter","orderPaymentFilter"].forEach(id=>$("#"+id)?.addEventListener("change",renderAdminOrders));
["paymentDatePreset","paymentDateFrom","paymentDateTo","paymentTypeFilter"].forEach(id=>$("#"+id)?.addEventListener("change",renderAdminPayments));$("#paymentOrderFilter")?.addEventListener("input",renderAdminPayments);
$("#downloadCustomerData")?.addEventListener("click",downloadCustomerExport);
["customerDateFrom","customerDateTo","customerExportType"].forEach(id=>$("#"+id)?.addEventListener("change",()=>{}));
$("#downloadOrderLabels")?.addEventListener("click",downloadOrderLabels);
$("#productImagePreview")?.addEventListener("click",e=>{const b=e.target.closest("[data-gallery-remove]");if(b){editingGallery.splice(+b.dataset.galleryRemove,1);renderImagePreview();}});
let draggedGalleryIndex=null;$("#productImagePreview")?.addEventListener("dragstart",e=>{const item=e.target.closest("[data-gallery-index]");if(item){draggedGalleryIndex=+item.dataset.galleryIndex;e.dataTransfer.effectAllowed="move";}});$("#productImagePreview")?.addEventListener("dragover",e=>{if(e.target.closest("[data-gallery-index]"))e.preventDefault();});$("#productImagePreview")?.addEventListener("drop",e=>{const item=e.target.closest("[data-gallery-index]");if(!item||draggedGalleryIndex===null)return;e.preventDefault();const target=+item.dataset.galleryIndex,move=editingGallery.splice(draggedGalleryIndex,1)[0];editingGallery.splice(target,0,move);draggedGalleryIndex=null;renderImagePreview();});
document.addEventListener("keydown",e=>{if(e.key==="Escape") $("#orderDetailsModal")?.classList.add("hidden");});
document.addEventListener("click",async e=>{
 if(e.target?.id==="orderDetailsModal"){e.target.classList.add("hidden");return;}
 const b=e.target.closest("[data-live],[data-order-action],[data-label-order],[data-payment-detail],[data-order-detail],[data-save-stock],[data-update-tracking],[data-cancel-customer-order],#downloadFilteredPaymentsCSV,#closePaymentDetail,#closeOrderDetails,#closeCustomerOrderDetails,#closeTrackingDetails,#downloadFilteredOrdersCSV");
 if(!b)return;
 if(b.id==="closePaymentDetail"){ $("#paymentDetailModal")?.classList.add("hidden"); return; }
 if(b.id==="closeOrderDetails"){ $("#orderDetailsModal")?.classList.add("hidden"); return; }
 if(b.id==="closeCustomerOrderDetails"){ $("#customerOrderDetailsModal")?.classList.add("hidden");return; }
 if(b.id==="closeTrackingDetails"){ $("#trackingDetailsModal")?.classList.add("hidden");return; }
 if(b.id==="downloadFilteredOrdersCSV"){downloadFilteredOrdersCSV();return;}
 if(b.id==="downloadFilteredPaymentsCSV"){downloadFilteredPaymentsCSV();return;}
 if(b.dataset.cancelCustomerOrder){const id=b.dataset.cancelCustomerOrder;try{const latest=await window.aplFirebase.getCustomerOrder(id);if(!latest)return;if(["shipped","delivered"].includes(String(latest.status||"").toLowerCase())){alert("Can't cancel the order once order is shipped");return;}const reason=window.prompt("Reason for Cancellation:");if(reason===null)return;if(!reason.trim()){alert("Please enter a reason for cancellation.");return;}await window.aplFirebase.cancelCustomerOrder(id,reason.trim());orders=orders.map(o=>String(o.id)===String(id)?{...o,status:"Cancelled",cancellationReason:reason.trim()}:o);write("apl_orders",orders);alert("Order Cancelled");await openMyOrder(id);loadMyOrders();}catch(err){const msg=err.message||"Please try again";if(msg.toLowerCase().includes("shipped"))alert("Can't cancel the order once order is shipped");else alert("Could not cancel order: "+msg);}return;}
 if(b.dataset.updateTracking){openTrackingDetails(b.dataset.updateTracking);return;}
 if(b.dataset.orderDetail){openOrderDetails(b.dataset.orderDetail);return;}
 if(b.dataset.labelOrder){downloadShippingLabel(b.dataset.labelOrder);return;}
 if(b.dataset.saveStock){
  const p=products.find(x=>String(x.id)===String(b.dataset.saveStock)),field=document.querySelector(`[data-stock="${CSS.escape(String(b.dataset.saveStock))}"]`);
  if(!p||!field)return;const next={...p,stockQuantity:Math.max(0,parseInt(field.value,10)||0)};
  b.disabled=true;try{await window.aplFirebase.saveProduct(next);products=products.map(x=>String(x.id)===String(next.id)?next:x);saveAll();renderAdminProducts();toast("Stock updated");}catch(err){toast("Stock update failed: "+err.message)}finally{b.disabled=false;}return;
 }
 if(b.dataset.live){
  const p=products.find(x=>String(x.id)===String(b.dataset.live));if(!p)return;
  const next={...p,isLive:b.dataset.liveValue==="0"};
  b.disabled=true;
  try{if(!window.aplFirebase?.saveProduct)throw new Error("Firebase is not connected");await window.aplFirebase.saveProduct(next);products=products.map(x=>String(x.id)===String(next.id)?next:x);saveAll();renderAdminProducts();toast(next.isLive?"Listing is live":"Listing turned off");}
  catch(err){toast("Listing update failed: "+(err.message||"Please try again"));}
  finally{b.disabled=false;}
  return;
 }
 if(b.dataset.orderAction){
  const id=b.dataset.orderId,st={accept:"Order Confirmed",reject:"Rejected",pack:"Packed",ship:"Shipped"}[b.dataset.orderAction];
  if(!st)return;
  let rejectionReason="";
  if(b.dataset.orderAction==="reject") { rejectionReason=window.prompt("Reason for Rejection:"); if(rejectionReason===null)return; rejectionReason=rejectionReason.trim(); if(!rejectionReason){alert("Please enter a reason for rejection.");return;} }
  b.disabled=true;
  try{if(!window.aplFirebase?.updateOrderStatus)throw new Error("Firebase is not connected");await window.aplFirebase.updateOrderStatus(id,st,rejectionReason);orders=orders.map(o=>String(o.id)===String(id)?{...o,status:st,...(rejectionReason?{rejectionReason}: {})}:o);write("apl_orders",orders);renderAdminOrders();toast("Order status updated");}
  catch(err){toast("Could not update order: "+(err.message||"Please try again"));}
  finally{b.disabled=false;}
  return;
 }
 if(b.dataset.restoreCancelledStock){
  const id=b.dataset.restoreCancelledStock;
  b.disabled=true;
  try{
   await window.aplFirebase.restoreCancelledOrderStock(id);
   orders=orders.map(o=>String(o.id)===String(id)?{...o,inventoryStatus:"restored",stockRestorePending:false}:o);
   write("apl_orders",orders);renderAdminOrders();toast("Stock restored successfully");
  }catch(err){toast("Could not restore stock: "+(err.message||"Please try again"));}
  finally{b.disabled=false;}
  return;
 }
 if(b.dataset.labelOrder){
  const o=orders.find(x=>String(x.id)===String(b.dataset.labelOrder));
  if(o){const rows=[["Order ID",o.id],["To",o.address?.name],["Mobile",o.address?.phone],["Address",[o.address?.address,o.address?.city,o.address?.state,o.address?.pin,o.address?.country].filter(Boolean).join(", ")],["From","AP Loomora, 7708326877, aploomora@gmail.com"],["Products",(o.items||[]).map(i=>i.name+" × "+(i.quantity||1)).join("; ")]];downloadCSV("shipping-label-"+o.id+".csv",rows);}
  return;
 }
 if(b.dataset.paymentDetail){openOrderDetails(b.dataset.paymentDetail);return;}
});
const TRACKING_STEPS=["Order Placed","Order Confirmed","Processing","Packed","Shipped","Delivered"];
$("#trackingForm").onsubmit=async e=>{
 e.preventDefault();const id=$("#trackingOrderId").value.trim(),out=$("#trackingResult");
 out.innerHTML='<p class="tracking-loading">Checking your order…</p>';
 try{const data=await window.aplFirebase.getOrderTracking(id);if(!data){out.innerHTML='<p class="tracking-error">Order not found. Please check the Order ID and try again.</p>';return;}
 const current=TRACKING_STEPS.indexOf(data.status);out.innerHTML=`<div class="tracking-summary"><b>Order ID</b><span>${esc(data.id)}</span><b>Order status</b><span>${esc(data.status||"Order Placed")}</span><b>Order total</b><span>${money(Number(data.total)||0)}</span></div><ol class="tracking-steps">${TRACKING_STEPS.map((step,i)=>`<li class="${i<=current?'done':''} ${i===current?'current':''}"><i>${i<current?'✓':i+1}</i><span>${step}</span></li>`).join("")}</ol><p class="tracking-footnote">Status is updated by AP Loomora when your order progresses.</p>`;
 }catch(err){console.error(err);out.innerHTML='<p class="tracking-error">Could not load tracking right now. Please try again later.</p>';}
};
$("#trackingDetailsForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,id=form.elements.orderId.value,courier=form.elements.courierServiceName.value.trim(),tracking=form.elements.trackingId.value.trim();
 const btn=form.querySelector('button[type="submit"]');btn.disabled=true;btn.textContent="Saving…";
 try{
  if(!window.aplFirebase?.updateOrderTrackingDetails)throw new Error("Tracking update service is unavailable.");
  const saved=await window.aplFirebase.updateOrderTrackingDetails(id,courier,tracking);
  orders=orders.map(o=>String(o.id)===String(id)?{...o,...saved}:o);write("apl_orders",orders);
  $("#trackingDetailsModal").classList.add("hidden");renderAdminOrders();toast("Tracking details saved");
 }catch(err){toast("Could not save tracking details: "+err.message);}
 finally{btn.disabled=false;btn.textContent="Save Tracking Details";}
});
$("#paymentDatePreset")?.addEventListener("change",()=>{const custom=$("#paymentDatePreset").value==="Custom Date Range";$("#paymentDateFrom").disabled=!custom;$("#paymentDateTo").disabled=!custom;renderAdminPayments();});
["paymentDateFrom","paymentDateTo","paymentTypeFilter","paymentOrderFilter"].forEach(id=>$("#"+id)?.addEventListener("change",renderAdminPayments));
["orderDatePreset","orderDateFrom","orderDateTo","orderPaymentFilter","orderCategoryFilter","orderStateFilter"].forEach(id=>$("#"+id)?.addEventListener("change",renderAdminOrders));
$("#placeOrderBtn").onclick=placeOrder;
$("#confirmCodOrderBtn")?.addEventListener("click",confirmCodOrder);
$("#cancelCodConfirm")?.addEventListener("click",()=>{if(codSubmissionInFlight)return;pendingCodOrder=null;showPage("checkout");});
$("#confirmPrepaidOrderBtn")?.addEventListener("click",confirmPrepaidOrder);
$("#cancelPrepaidConfirm")?.addEventListener("click",()=>{if(prepaidSubmissionInFlight)return;pendingCodOrder=null;showPage("checkout");});
const CLOUDINARY_CLOUD_NAME = "vtyxmi6o";
const CLOUDINARY_UPLOAD_PRESET = "aploomora_products";
async function uploadProductImageToCloudinary(file){
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  form.append("folder", "aploomora/products");
  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, { method: "POST", body: form });
  const result = await response.json().catch(()=>({}));
  if (!response.ok || !result.secure_url) throw new Error(result.error?.message || "Cloudinary image upload failed");
  return result.secure_url;
}
$("#productImageFile").addEventListener("change",e=>{
  const files=[...e.target.files];
  if(!files.length)return;
  if(files.length>5){toast("Choose up to 5 product photos");e.target.value="";return}
  const invalid=files.find(file=>!file.type.startsWith("image/")||file.size>10*1024*1024);
  if(invalid){toast(!invalid.type.startsWith("image/")?"Please choose image files only":"Each image must be 10 MB or smaller");e.target.value="";return}
  const preview=$("#productImagePreview");renderImagePreview();files.forEach((file,i)=>{const u=URL.createObjectURL(file);preview.insertAdjacentHTML("beforeend",`<div class="upload-thumb temp-upload"><img src="${u}" alt="New upload ${i+1}"><small>New image ${i+1}</small></div>`);});
});
$("#productForm").onsubmit=async e=>{
  e.preventDefault();
  const f=e.target,fd=new FormData(f),p=Object.fromEntries(fd.entries());
  const submitButton=f.querySelector('button[type="submit"]');
  const imageFiles=[...$("#productImageFile").files];
  const rawId=String(p.id||"").trim();
  const existing=rawId?products.find(x=>String(x.id)===rawId):null;
  p.id=existing?existing.id:(rawId?(/^\d+$/.test(rawId)?Number(rawId):rawId):Math.max(0,...products.map(x=>Number(x.id)||0))+1);
  const previous=existing||products.find(x=>String(x.id)===String(p.id));
  p.isLive=f.elements.isLive ? f.elements.isLive.checked : (previous?.isLive!==false);p.sku=String(p.sku||"").trim();p.price=+p.price;p.old=+p.old||p.price;p.stockQuantity=Math.max(0,parseInt(p.stockQuantity,10)||0);p.boughtCount=Math.max(0,parseInt(p.boughtCount,10)||0);
  const hosted=(p.imageUrl||"").trim();
  if(hosted&&!/^https:\/\//i.test(hosted)){toast("Image URL must start with https://");return}
  if(submitButton){submitButton.disabled=true;submitButton.textContent=imageFiles.length?`Uploading ${imageFiles.length} image(s)…`:"Saving…"}
  try{
    if(imageFiles.length){
      toast(`Uploading ${imageFiles.length} product image(s)…`);
      const uploaded=[];
      for(let i=0;i<imageFiles.length;i++){
        if(submitButton)submitButton.textContent=`Uploading image ${i+1}/${imageFiles.length}…`;
        uploaded.push(await uploadProductImageToCloudinary(imageFiles[i]));
      }
      p.images=[...editingGallery,...uploaded];
      p.image=p.images[0]||"";
    } else if(hosted) {
      p.image=hosted;
      p.images=[...editingGallery.filter(x=>x!==hosted),hosted];
    } else if(previous) {
      p.images=[...editingGallery];
      p.image=p.images[0]||previous.image||"";
    } else {
      p.images=[];
      p.image="";
    }
    delete p.imageUrl;
    const i=products.findIndex(x=>String(x.id)===String(p.id));
    if(i>=0)products[i]=p;else products.unshift(p);
    saveAll();
    if(window.aplFirebase) await window.aplFirebase.saveProduct(p);
    toast(`Product saved with ${p.images.length} image(s).`);
    resetProduct();
    renderHome();renderListing();renderAdmin();
  }catch(err){
    toast("Save failed: "+(err.message||"Please try again"));
  }finally{
    if(submitButton){submitButton.disabled=false;submitButton.textContent="Save product"}
  }
};
$("#adminLink")?.addEventListener("click",()=>showPage("admin"));
async function adminSignIn(){let email=$("#adminEmail").value.trim(),password=$("#adminPassword").value;if(!email||!password){toast("Enter admin email and password");return}try{await window.aplFirebase.signIn(email,password);renderAdmin();toast("Admin signed in securely")}catch(err){toast(err.message||"Sign-in failed")}}
function attachFirebaseAuth(){if(!window.aplFirebase||window.aplFirebaseAttached)return;window.aplFirebaseAttached=true;
  // Load public product catalogue for every visitor, not only signed-in admins.
  window.aplFirebase.watchProducts(cloud=>{
    if(Array.isArray(cloud) && cloud.length){
      products=cloud.map(p=>({...p,id:Number(p.id)||p.id,image:p.image||(Array.isArray(p.images)?p.images[0]:"")||p.imageUrl||""}));
      write("apl_products",products);
    }
    // Re-render every home carousel after the first Firestore snapshot, even when
    // the catalogue is temporarily empty or product images arrive in `images`.
    renderHome();renderListing();
    // A refresh can restore the product route before Firestore finishes loading.
    // Re-render the active product once the live catalogue is available.
    if(!$("#productPage").classList.contains("hidden") && selectedProduct!=null){
      renderProduct(selectedProduct);
      updateProductDeliveryEstimate();
    }
    if(!$("#adminPage").classList.contains("hidden"))renderAdmin();
  },err=>console.warn("Live product sync unavailable",err));
  window.aplFirebase.onAuthStateChanged(user=>{if(user && (user.email||"").toLowerCase()!=="aploomora@gmail.com")window.aplFirebase.saveCustomerProfile(user).catch(console.warn);if(user)loadCustomerShoppingState(user);else{write("apl_abandoned_checkout",[]);renderHome();}refreshCustomerPanel();
    if(user && (user.email||"").toLowerCase()==="aploomora@gmail.com" && !window.aplOrdersWatching){window.aplOrdersWatching=true;window.aplFirebase.watchOrders(cloudOrders=>{orders=uniqueAdminOrders(cloudOrders);write("apl_orders",orders);renderAdmin();},err=>console.error("Order sync failed",err));}
    if(!$("#adminPage").classList.contains("hidden"))renderAdmin();
    refreshCustomerPanel();
  });
}
window.addEventListener("apl-firebase-ready",attachFirebaseAuth);if(window.aplFirebase)attachFirebaseAuth();
window.addEventListener("scroll",()=>{document.body.classList.remove("brand-scrolled");},{passive:true});
window.addEventListener("resize",updateCategoryNavigation);$("#year").textContent=new Date().getFullYear();saveAll();renderHome();const initialPage=restoreCurrentPage();showPage(initialPage,true);setInterval(()=>{if(!$("#productPage").classList.contains("hidden"))updateProductDeliveryEstimate()},60000);
document.addEventListener("keydown",e=>{if(e.key==="Escape")$("#imageLightbox").classList.add("hidden")});
