const urls = [
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/Bourke%E2%80%99s_Luck_Potholes%2C_Panorama_Route%2C_South_Africa_%2835014323205%29.jpg/1280px-Bourke%E2%80%99s_Luck_Potholes%2C_Panorama_Route%2C_South_Africa_%2835014323205%29.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/3/33/Bourke%E2%80%99s_Luck_Potholes%2C_Panorama_Route%2C_South_Africa_%2835014323205%29.jpg",
  "https://qfctezxqcomhrasrsvjg.supabase.co/storage/v1/object/public/recipe-uploads/recipe-images/relevance/delelele-botswana.jpg",
  "https://www.ladhaquest.com/og-image.jpg",
];

for (const url of urls) {
  const res = await fetch(url, {
    redirect: "follow",
    headers: { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
  });
  console.log(
    JSON.stringify({
      url: url.slice(0, 90),
      status: res.status,
      type: res.headers.get("content-type"),
      final: res.url.slice(0, 90),
    })
  );
}
