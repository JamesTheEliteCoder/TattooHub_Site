// Generate a single portable file from the same sources served by the preview.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root,file), "utf8");
const mime = {svg:"image/svg+xml",png:"image/png",jpg:"image/jpeg",ttf:"font/ttf"};
function inline(file) {
    const bytes = fs.readFileSync(path.join(root,file));
    return "data:"+mime[file.split(".").pop()]+";base64,"+bytes.toString("base64");
}
function build() {
    let doc = read("index.html");
    doc = doc.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,name) =>
        "<style>\n"+read(name).replaceAll("../assets/","assets/")+"\n</style>");
    doc = doc.replace(/<script src="([^"]+)">\s*<\/script>/g,(_,name) => {
        const mesh = name === "js/designer.js" ? read("assets/body.js") : "";
        return "<script>\n"+mesh+"\n"+read(name)+"\n</script>";
    });
    doc = doc.replace(/assets\/(?:work\/)?[\w-]+\.(?:svg|jpg|png|ttf)/g, inline);
    return doc+"\n<!-- "+read("assets/anton-license.txt")+" -->\n";
}
if (require.main === module) {
    const folder = path.join(root,"dist");
    fs.mkdirSync(folder,{recursive:true});
    const dest = path.join(folder,"Tattoo-Hub.html");
    fs.writeFileSync(dest,build());
    console.log("Standalone site written to "+dest);
}
module.exports = build;
