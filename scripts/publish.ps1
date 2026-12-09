param(
    [string]$Message = "Update Q&A pages"
)
$ErrorActionPreference = "Stop"
Set-Location "C:\Users\고보민\.gemini\antigravity\scratch\xistory-lit3-qa"
python scripts/build_manifest.py
git add -A
$status = git status --porcelain
if ($status) {
    git commit -m $Message
    git push origin main
} else {
    Write-Output "No changes to commit."
}
