import urllib.request
import urllib.parse
from bs4 import BeautifulSoup
import json

URL = "https://www.islamiskaforbundet.se/wp-content/plugins/bonetider/Bonetider_Widget.php"

MONTHS = {
    2026: range(1, 13),
    2027: range(14, 26)
}

prayer_times = {}

for year, months in MONTHS.items():
    for month_value in months:
        data = urllib.parse.urlencode({
            "ifis_bonetider_page_city": "Stockholm, SE",
            "ifis_bonetider_page_month": str(month_value)
        }).encode()

        request = urllib.request.Request(URL, data=data)

        with urllib.request.urlopen(request) as response:
            html = response.read().decode("utf-8")

        soup = BeautifulSoup(html, "html.parser")
        rows = soup.select("tbody#ifis_bonetider tr")
        tbody = soup.select_one("tbody#ifis_bonetider")
        cells = tbody.find_all("td", recursive=True)

        month = month_value if year == 2026 else month_value - 13

        for i in range(0, len(cells), 7):
            day = int(cells[i].get_text(strip=True))
            date = f"{year}-{month:02d}-{day:02d}"

            prayer_times[date] = {
                "Fajr": cells[i + 1].get_text(strip=True),
                "Sunrise": cells[i + 2].get_text(strip=True),
                "Dhuhr": cells[i + 3].get_text(strip=True),
                "Asr": cells[i + 4].get_text(strip=True),
                "Maghrib": cells[i + 5].get_text(strip=True),
                "Isha": cells[i + 6].get_text(strip=True)
            }

for year in MONTHS:
    yearly_data = {
        date: times
        for date, times in prayer_times.items()
        if date.startswith(str(year))
    }

    with open(f"data/prayer-times-{year}.json", "w", encoding="utf-8") as file:
        json.dump(yearly_data, file, ensure_ascii=False, indent=2)

print(f"\nTotal dates extracted: {len(prayer_times)}")