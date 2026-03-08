
-- Allow authenticated users to upload to pet-photos bucket
CREATE POLICY "Authenticated users can upload pet photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'pet-photos');

-- Allow authenticated users to upload to med-photos bucket
CREATE POLICY "Authenticated users can upload med photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'med-photos');

-- Allow authenticated users to upload to health-documents bucket
CREATE POLICY "Authenticated users can upload health documents"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'health-documents');

-- Allow public read for pet-photos (public bucket)
CREATE POLICY "Public read pet photos"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'pet-photos');

-- Allow public read for med-photos (public bucket)
CREATE POLICY "Public read med photos"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'med-photos');

-- Allow authenticated users to read health documents
CREATE POLICY "Authenticated read health documents"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'health-documents');

-- Allow authenticated users to delete their own uploads
CREATE POLICY "Authenticated users can delete own pet photos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'pet-photos');

CREATE POLICY "Authenticated users can delete own med photos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'med-photos');

CREATE POLICY "Authenticated users can delete own health documents"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'health-documents');
