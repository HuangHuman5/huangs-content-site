# Huang's Content
https://huanghuman5.github.io/huangs-content-site/

## Editing
- **Albums:** edit `_data/albums.csv` (`rating,album,artist`). Wrap values containing commas in quotes.
  Then run `python3 fetch_covers.py` to download any missing covers into `album-covers/`.
  Manual covers: name the file `<artist-slug>-<album-slug>.jpg` (lowercase, hyphens).
- **Nav links:** edit `_data/nav.yml` (shared by every page, active page highlights automatically).
- **Header/footer:** edit `_layouts/default.html`.
- **Projects:** edit `_data/projects.yml`.
- **Email / GitHub link:** edit `_config.yml`.
- **Resume:** edit `resume.html`.
- **Styling:** edit `style.css`.
