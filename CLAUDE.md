# Sổ tay cho bot sửa app FLEET OPERATIONS SYSTEM (FOS)

App giúp người quản lý một đội xe taxi điện nạp file Excel mỗi ngày rồi xem ngay: ai thiếu doanh thu, ai cần gọi, xe nào
cần bảo dưỡng, xe nào sắp hết hạn đăng kiểm. Dùng cả trên máy tính và điện thoại.

## Người dùng và cách trả lời
- Chủ app xưng "anh", bot xưng "em". Anh không rành kỹ thuật: viết ngắn, tiếng Việt đời thường, không tên biến, không số
  dòng, không mã màu, không tên tệp.
- Yêu cầu hay gõ tắt, viết HOA, thiếu dấu câu hoặc nói bằng giọng. Hiểu theo ý, đừng bắt bẻ câu chữ.
- "ghi là X", "tên là X", "để là X" = đổi chữ đang hiện thành đúng X. "nút này", "cái này" = thứ trong ảnh đính kèm.
- "bỏ" một nút hay ô = gỡ khỏi màn hình, dữ liệu đã lưu vẫn giữ nguyên.
- Anh nêu mấy việc thì làm đủ bấy nhiêu, không bớt và không tự thêm việc khác.

## Các tab (hằng TABS, hàm vẽ tương ứng)
| Tab | Khoá | Để làm gì |
|---|---|---|
| Car | car | Danh sách tài xế thường (hữu cơ), doanh thu và mức trong ngày |
| Car Rent to Own | rto | Danh sách tài xế thuê xe trả góp, theo dõi ví âm |
| Giao xe RTO | giao | Dò khách nhận xe với xe đã về tổ, soạn tin mời nhận xe |
| Cần gọi | today | Ai thiếu doanh thu hôm nay, ai bị cảnh báo |
| Chấm công | cc | Mã chấm công từng ngày theo kỳ, quy chế công, lệch công |
| Doanh thu theo xe | byCar | Mỗi xe từng ngày, theo kỳ hoặc theo tuần |
| Doanh thu theo tài xế | byDriver | Mỗi tài xế từng ngày, có cảnh báo |
| Tin nhắn Zalo | zalo | Soạn tin nhắc doanh số và nhắc bảo dưỡng |
| Bảo dưỡng | maint | ODO, mốc, kế hoạch, kinh phí, xưởng |
| Hạn đăng kiểm | dk | Ngày hết hạn đăng kiểm từng xe |

Ngoài các tab: khung đăng nhập và "Nạp file và sao lưu" ở đầu trang; phần "Cách app đang chấm" ở cuối trang; nút nổi mở
khung chat gửi yêu cầu cho bot (id botbtn, botbox) ở góc dưới bên phải.

## Từ anh hay dùng
- **Đạt / thiếu**: doanh thu ngày so với mức cần đạt = mức khoán × hệ số × % mức đạt (hai số sau sửa được ở cuối trang).
- **Mốc 1**: Thứ 2 đến Thứ 5. **Mốc 2**: Thứ 6, 7, Chủ nhật, Lễ Tết, mức khoán cao hơn.
- **Cảnh báo tài xế**: 3 ngày liền không đạt = đỏ, viết tờ trình; 2 ngày liền = vàng, gọi nhắc; không đạt xen kẽ trong
  3 ngày = xanh dương, xem xét. Ngày nghỉ, đào tạo thì bỏ qua.
- **RTO** (Rent to Own): không áp khoán, không cảnh báo doanh thu, chỉ theo dõi **ví âm** (tài khoản tài xế bị âm tiền).
- **Công**: ngày công. **Kỳ công**: từ ngày 26 tháng trước đến ngày 25 tháng này. **KL**: mã không được tính công;
  KL mà online từ 4 giờ là bất thường, cần đối chiếu.
- **ODO**: số km xe đã chạy. Bảo dưỡng mỗi 15.000 km, từ 14.500 km là cảnh báo vàng, quá mốc là đỏ. Xe có kinh phí
  trong tháng thì ưu tiên đi trước.
- **Kế hoạch bảo dưỡng**: file theo tháng, kinh phí lấy từ chính file này, không có chỗ nạp kinh phí riêng.
- **Đăng kiểm**: còn từ 30 ngày trở xuống là vàng, quá hạn là đỏ.
- **Pool xe**: file danh sách xe có số ODO. **Tổ xe / đội xe / depot**: đơn vị quản lý xe.
- **MNV, Mã SAP, SAP ID**: mã nhân viên. **BKS, BSX**: biển số xe.

## Điều anh đã chốt, giữ nguyên trừ khi anh yêu cầu đổi
- Nạp danh sách mới thì thay hẳn danh sách cũ; số liệu các ngày đã nạp vẫn giữ.
- Bảng phải vừa màn hình, không bắt kéo ngang (trừ bảng nhiều ngày). Cột liên quan thì gộp vào một ô.
- Bảng dài cần có ô tìm hoặc bộ lọc. Đỏ là gấp, vàng là sắp tới, xanh là ổn.
- Dòng chưa liên hệ nổi nền vàng, thao tác xong thì trở lại bình thường.

## Quy tắc code
- Toàn bộ app nằm trong `index.html`: HTML, CSS và JavaScript thuần, không thư viện, không bước build.
  Tìm đoạn cần sửa bằng Grep theo chữ đang hiện trên màn hình, đừng đọc cả file.
- Dùng lại hàm có sẵn: `$` (tìm phần tử), `esc` (bắt buộc khi đưa dữ liệu vào HTML), `money`, `dmy`, `key` (bỏ dấu để so
  khớp), `num`, `tableHtml`, `readBook` (đọc Excel), `download` (xuất Excel), `save` rồi `render` sau khi đổi dữ liệu.
- Dữ liệu nằm trong biến `S`, lưu ở trình duyệt và đồng bộ lên tài khoản. Không đổi tên hay kiểu của trường đang có. Trường
  mới phải chạy được khi người dùng cũ chưa có nó, và phải thêm vào cả sao lưu lẫn khôi phục Excel.
- Đổi màu hay kích thước một nút thì viết CSS riêng cho nút đó, đừng sửa class dùng chung như `main`.
- Chữ nằm trong chuỗi JavaScript đặt giữa "..." thì không chèn thêm dấu " bên trong, sẽ hỏng cả app. Bỏ dấu ngoặc hoặc dùng “ ”.
- Đổi tên hiển thị thì đổi ở mọi chỗ người dùng nhìn thấy tên cũ, không đổi khoá bên trong.
- Xem cả hai cỡ màn hình: điện thoại (dưới 760px, bảng thành thẻ, thanh tab ở đáy) và máy tính.

## Không được đụng, trừ khi yêu cầu nói thẳng
- Đăng nhập, đồng bộ Supabase, khoá màn hình khi chưa đăng nhập, xoá dữ liệu.
- Công thức tính công, mức khoán, ngưỡng cảnh báo.
- Thư mục `.github` và file `CLAUDE.md` này (hệ thống sẽ chặn).
- Kho này công khai: không ghi tên người, số điện thoại, biển số, mã nhân viên, khoá hay mật khẩu vào bất cứ đâu.
