# đổi mỗi sheet Excel thành một file chữ để Claude đọc; file chỉ nằm trên máy chạy tạm
import csv, sys, openpyxl

book = openpyxl.load_workbook(sys.argv[1], read_only=True, data_only=True)
for i, ws in enumerate(book.worksheets[:20], 1):
    with open(f".dinhkem/sheet{i}.csv", "w", encoding="utf-8", newline="") as f:
        out = csv.writer(f)
        out.writerow([f"# sheet: {ws.title}"])
        for n, row in enumerate(ws.iter_rows(values_only=True)):
            if n >= 5000:
                out.writerow(["# (cắt bớt, còn nữa)"])
                break
            if any(v not in (None, "") for v in row):
                out.writerow(["" if v is None else v for v in row])
