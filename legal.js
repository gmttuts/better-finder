// Refunds, Terms and Privacy (owner, 6 Dec 2026). The texts live here, in English and Vietnamese; the other site
// languages show the English one with a note. Each page has <article data-legal="refunds|terms|privacy">.
// Facts come from content.js (prices, 30-day refund, Polar) and from the app's own code (what it sends, where it keeps
// data); change them together. Not legal advice: a lawyer should read these before the store opens.
(() => {
  const MAIL = '<a href="mailto:hello@dezi.gallery">hello@dezi.gallery</a>';
  const UPDATED = "2026-12-06";
  const L = {};

  L.refunds = {
    en: { title: "Refunds", html: `
<h2 id="r-30">30 days, no questions asked</h2>
<p>If Better Explora Pro or Team is not right for you, you can have your money back within 30 days of buying. You don't need to give a reason.</p>
<h2 id="r-how">How to ask</h2>
<ul>
<li>Write to ${MAIL} from the email you used to buy, or include it in your message. The order number from your receipt helps but is not required.</li>
<li>We send the refund through Polar, the store that sold you the license, to the card or account you paid with.</li>
<li>How long the money takes to show up depends on your bank or card, usually a few business days.</li>
</ul>
<h2 id="r-key">Your license key</h2>
<p>Once the refund is made, the license key is turned off and the app goes back to the free version on every computer that used it. Nothing you made is lost: your files, playlists and saved workspaces stay where they are.</p>
<h2 id="r-after">After 30 days</h2>
<p>Refunds after 30 days are not guaranteed. If something is wrong with the app, write to us anyway and we will try to fix it or find a fair answer.</p>
<h2 id="r-try">Try before you buy</h2>
<p>Pro can be tried free for 14 days in the app, with nothing to pay and no card needed.</p>` },
    vi: { title: "Hoàn tiền", html: `
<h2 id="r-30">30 ngày, không cần lý do</h2>
<p>Nếu Better Explora Pro hoặc Team không hợp với bạn, bạn được hoàn tiền trong vòng 30 ngày kể từ lúc mua. Bạn không cần nêu lý do.</p>
<h2 id="r-how">Cách yêu cầu</h2>
<ul>
<li>Viết cho ${MAIL} từ email đã dùng để mua, hoặc ghi email đó trong thư. Có mã đơn hàng trong hoá đơn thì tốt, không có cũng được.</li>
<li>Chúng tôi hoàn tiền qua Polar, cửa hàng đã bán license cho bạn, về đúng thẻ hoặc tài khoản bạn đã trả.</li>
<li>Thời gian tiền về tuỳ ngân hàng hoặc loại thẻ, thường vài ngày làm việc.</li>
</ul>
<h2 id="r-key">License key của bạn</h2>
<p>Khi đã hoàn tiền, license key sẽ bị tắt và app trở về bản miễn phí trên mọi máy đã dùng key đó. Không mất gì bạn đã tạo: file, playlist và workspace đã lưu vẫn còn nguyên.</p>
<h2 id="r-after">Sau 30 ngày</h2>
<p>Sau 30 ngày thì không chắc được hoàn tiền. Nếu app có lỗi, bạn cứ viết cho chúng tôi, chúng tôi sẽ cố sửa hoặc tìm cách giải quyết công bằng.</p>
<h2 id="r-try">Dùng thử trước khi mua</h2>
<p>Pro có thể dùng thử miễn phí 14 ngày ngay trong app, không phải trả tiền, không cần thẻ.</p>` },
  };

  L.terms = {
    en: { title: "Terms of Use", html: `
<h2 id="t-who">Who we are</h2>
<p>Better Explora is a file browser for media, made by an independent developer (“we”). You can reach us at ${MAIL}. By downloading or using Better Explora you agree to these terms.</p>
<h2 id="t-free">The free version</h2>
<p>The free version costs nothing, needs no account and shows no ads. You may use it at home or at work.</p>
<h2 id="t-pro">Pro and Team licenses</h2>
<ul>
<li><b>Pro</b> is a one-time purchase. One license key works on up to 3 computers of yours, on Mac, Windows or Linux.</li>
<li><b>Team</b> is one license key for up to 15 computers in one team or company.</li>
<li>A license lets you use Pro for as long as you like. It includes 1 year of updates from the day you buy; every version released in that year is yours to keep. After that you can keep using the version you have, or renew updates.</li>
<li>Pro can be tried free for 14 days in the app.</li>
<li>Please don't share, sell or publish your key, and don't try to get around the license check. We may turn off a key that is shared publicly or used on far more computers than it allows.</li>
</ul>
<h2 id="t-pay">Payment</h2>
<p>Purchases are handled by <a href="https://polar.sh">Polar</a>, our merchant of record: Polar takes the payment, adds sales tax or VAT where it applies and sends the invoice. Polar's own terms also apply to the purchase. Prices are in US dollars. Refunds are described on the <a href="refunds.html">Refunds</a> page.</p>
<h2 id="t-files">Your files</h2>
<p>Better Explora works on the files and folders you open. Actions you start, such as rename, move, convert, compress or delete, change your files as you ask. Keep backups of work that matters. Your files stay yours; we never get a copy of them.</p>
<h2 id="t-other">Other services</h2>
<p>Some features use services you choose and set up yourself, such as an AI provider with your own API key. What you send to them is covered by their terms and their privacy policies. Better Explora includes open-source components that keep their own licenses.</p>
<h2 id="t-warranty">No warranty</h2>
<p>We work hard to make Better Explora reliable, but it is provided “as is”, without warranties of any kind, to the extent the law allows. Some file formats can only be read in part, and previews may differ from the app that made the file.</p>
<h2 id="t-liability">Limit of liability</h2>
<p>To the extent the law allows, we are not liable for lost data, lost profits or indirect damages from using the app. Our total liability is limited to what you paid us for Better Explora in the 12 months before the claim. Nothing here limits rights you have under the consumer law of your country.</p>
<h2 id="t-changes">Changes</h2>
<p>We may update these terms. The date at the top of this page shows the latest version; changes don't take away a license you have already bought.</p>` },
    vi: { title: "Điều khoản sử dụng", html: `
<h2 id="t-who">Chúng tôi là ai</h2>
<p>Better Explora là trình duyệt file cho dân media, do một nhà phát triển độc lập làm ra (“chúng tôi”). Liên hệ: ${MAIL}. Khi tải về hoặc dùng Better Explora, bạn đồng ý với các điều khoản này.</p>
<h2 id="t-free">Bản miễn phí</h2>
<p>Bản miễn phí không mất tiền, không cần tài khoản và không có quảng cáo. Bạn được dùng ở nhà hay ở nơi làm việc đều được.</p>
<h2 id="t-pro">License Pro và Team</h2>
<ul>
<li><b>Pro</b> trả một lần. Một license key dùng được trên tối đa 3 máy của bạn, Mac, Windows hoặc Linux.</li>
<li><b>Team</b> là một license key cho tối đa 15 máy trong một nhóm hay một công ty.</li>
<li>License cho phép dùng Pro bao lâu tuỳ bạn. License kèm 1 năm cập nhật tính từ ngày mua; mọi phiên bản phát hành trong năm đó là của bạn. Sau đó bạn cứ dùng tiếp phiên bản đang có, hoặc gia hạn cập nhật.</li>
<li>Pro dùng thử được miễn phí 14 ngày ngay trong app.</li>
<li>Xin đừng chia sẻ, bán hay đăng key công khai, và đừng tìm cách vượt qua bước kiểm tra license. Chúng tôi có thể tắt key bị đăng công khai hoặc dùng trên quá nhiều máy so với quy định.</li>
</ul>
<h2 id="t-pay">Thanh toán</h2>
<p>Việc mua bán do <a href="https://polar.sh">Polar</a> đảm nhận với vai trò bên bán hàng (merchant of record): Polar nhận tiền, cộng thuế bán hàng hay VAT nếu có và gửi hoá đơn. Điều khoản của Polar cũng áp dụng cho giao dịch. Giá tính bằng đô la Mỹ. Việc hoàn tiền ghi ở trang <a href="refunds.html">Hoàn tiền</a>.</p>
<h2 id="t-files">File của bạn</h2>
<p>Better Explora làm việc trên các file và thư mục bạn mở. Những thao tác bạn bấm, như đổi tên, di chuyển, chuyển định dạng, nén hay xoá, sẽ thay đổi file đúng như bạn yêu cầu. Hãy sao lưu những việc quan trọng. File vẫn là của bạn; chúng tôi không bao giờ nhận bản sao nào.</p>
<h2 id="t-other">Dịch vụ khác</h2>
<p>Một số tính năng dùng dịch vụ do bạn chọn và tự cài đặt, như nhà cung cấp AI với API key của bạn. Những gì gửi tới họ tuân theo điều khoản và chính sách quyền riêng tư của họ. Better Explora có dùng các thành phần mã nguồn mở, mỗi thành phần giữ giấy phép riêng.</p>
<h2 id="t-warranty">Không bảo hành</h2>
<p>Chúng tôi cố gắng để Better Explora chạy ổn định, nhưng app được cung cấp “nguyên trạng”, không kèm bảo hành nào, trong phạm vi pháp luật cho phép. Có định dạng file chỉ đọc được một phần, và bản xem trước có thể khác với app đã tạo ra file.</p>
<h2 id="t-liability">Giới hạn trách nhiệm</h2>
<p>Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm về mất dữ liệu, mất lợi nhuận hay thiệt hại gián tiếp do dùng app. Tổng trách nhiệm của chúng tôi không quá số tiền bạn đã trả cho Better Explora trong 12 tháng trước khi khiếu nại. Điều này không làm mất quyền bạn có theo luật bảo vệ người tiêu dùng ở nước bạn.</p>
<h2 id="t-changes">Thay đổi</h2>
<p>Chúng tôi có thể cập nhật các điều khoản này. Ngày ở đầu trang là phiên bản mới nhất; thay đổi không lấy đi license bạn đã mua.</p>` },
  };

  // Privacy: legal-privacy.js, built from the owner's drafts (scripts/legal/build.py); shorter titles for the page
  const P = window.LEGAL_PRIVACY;
  if (P) L.privacy = { en: { ...P.en, title: "Privacy Policy" }, vi: { ...P.vi, title: "Chính sách quyền riêng tư" } };

  // ---- the page: title, date, a contents list from the h2s, the body; again when the language changes
  const S = window.SITE || {}, box = document.querySelector("[data-legal]");
  if (!box) return;
  window.LEGAL = L;
  function render(lang) {
    const doc = L[box.dataset.legal];
    if (!doc) return;
    const own = doc[lang] ? lang : "en";
    const v = doc[own];
    const t = (k) => ((S.text || {})[k] || {})[lang] || ((S.text || {})[k] || {}).en || "";
    document.title = `Better Explora: ${v.title}`;
    box.querySelector("h1").textContent = v.title;
    box.querySelector("[data-legal-date]").textContent = t("legal.updated").replace("{d}", new Date(UPDATED + "T12:00:00").toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }));
    const note = box.querySelector("[data-legal-note]");
    note.hidden = own === lang;
    note.textContent = t("legal.english");
    const body = box.querySelector("[data-legal-body]");
    body.innerHTML = v.html;
    box.querySelector("[data-legal-toc]").innerHTML = [...body.querySelectorAll("h2[id]")].map((h) => `<a href="#${h.id}">${h.textContent}</a>`).join("");
  }
  render(document.documentElement.lang || "en");
  document.addEventListener("langchange", (e) => render(e.detail || document.documentElement.lang));
})();
