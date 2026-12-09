# Muhammad Moazam Shabbir – Portfolio

Personal portfolio site for Muhammad Moazam Shabbir, Administrative Officer and full-stack developer based in Lahore, Pakistan.

**Live site:** https://moazam230.github.io/moazam.github.io/

## What's on it

- **About** – background in office administration and IT support, alongside a BS in Computer Science
- **Skills and services** – office operations, IT support, Microsoft 365 and web development
- **Featured project** – AM Estate, a full-stack real-estate listing platform built with React, Node.js, Express and MongoDB
- **Experience, education and certifications**
- **Contact**

## Built with

- HTML, CSS and vanilla JavaScript, with no build step
- A 3D hero scene in `js/scene.js`

## Structure

```text
index.html        The single page
css/style.css     All styles
js/main.js        Navigation, animations and page behaviour
js/scene.js       3D hero scene
assets/           Photos and the project screenshot
```

## Run it locally

The 3D scene is loaded as a JavaScript module, so open the site through a local server instead of double-clicking `index.html`:

```bash
git clone https://github.com/Moazam230/moazam.github.io.git
cd moazam.github.io
python -m http.server 8000
```

Then visit http://localhost:8000.

## Deployment

The site is hosted on GitHub Pages and published from the root of the `main` branch. Every push to `main` redeploys it.
