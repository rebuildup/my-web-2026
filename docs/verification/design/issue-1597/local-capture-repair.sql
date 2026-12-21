-- Issue #1597 — LOCAL CAPTURE FIXTURE repair only (NOT applied to production).
-- Mirrors the repaired canonical (src/portfolio/notion/snapshot.json) into the
-- local D1 capture state so the rendered list reflects the canonical curation.
-- The production D1 equivalent is an operator step (see PR body).

-- ac-test: cover -> badge screenshot (own media, key already in R2)
UPDATE portfolio_media SET is_cover = 0 WHERE id = 'prodm_prod_ac-test_0';
INSERT OR IGNORE INTO portfolio_media
  (id, project_id, r2_key, content_type, width, height, alt, caption, is_cover, display_order, created_at)
VALUES
  ('prodm_prod_ac-test_1', 'prod_ac-test',
   'portfolio/notion/ca20751a8a539950cb234adab00960c2e0bc056f5d46e6287e72e2e7a40ff22b.png',
   'image/png', 816, 87,
   '問題ページ右下に表示される ac-test バッジの実スクリーンショット（abc460_a）。',
   '問題ページ右下に表示される ac-test バッジの実スクリーンショット（abc460_a）。',
   1, 1, 1797700756221);

-- homura: cover -> own MV frame_105087 (fade-in black frame_22232 is an empty frame)
UPDATE portfolio_media SET is_cover = 0 WHERE id = 'prodm_prod_homura_0';
INSERT OR IGNORE INTO portfolio_media
  (id, project_id, r2_key, content_type, width, height, alt, caption, is_cover, display_order, created_at)
VALUES
  ('prodm_prod_homura_7', 'prod_homura',
   'portfolio/homura/homura/media_1763979419960_eivupgusy-videoframe_105087.png',
   'image/png', 1280, 720,
   'videoframe_105087', 'videoframe_105087', 1, 7, 1797700756221);

-- nulloto: cover -> own CMS cover (app10032); remove the two misattributed
-- vlcsnap rows (byte-identical to kosen-fes2025-ending's cover video frame)
DELETE FROM portfolio_media
WHERE r2_key = 'portfolio/nulloto/NullOto/media_1763992021441_gqoz0974e-vlcsnap-2025-11-24-19h38m34s975.png'
  AND project_id = 'prod_nulloto';
UPDATE portfolio_media SET is_cover = 1
WHERE id = 'prodm_home_118'
  AND r2_key = 'portfolio/nulloto/NullOto/media_1763992036391_huawvw3hr-app10032_pages-to-jpg-0001.jpg';

-- kakumei: remove the 28-byte "upload-test" non-image row
DELETE FROM portfolio_media
WHERE id = 'prodm_home_35'
  AND r2_key = 'portfolio/kakumei/kakumei/media_1786780004253_09119921df504256a0ba073f564bde68-test-upload.png';
