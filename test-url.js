function getPreviewUrl(url) {
  if (!url) return '';
  if (url.includes('drive.google.com')) {
    return url.replace(/\/view.*/, '/preview');
  }
  if (url.startsWith('data:')) {
    return url;
  }
  return `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`;
}
console.log(getPreviewUrl('https://drive.google.com/file/d/123/view?usp=sharing'));
console.log(getPreviewUrl('https://example.com/resume.pdf'));
