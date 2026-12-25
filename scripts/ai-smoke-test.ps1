param(
  [string]$BaseUrl = "http://localhost:8080",
  [string]$SellerEmail = "",
  [string]$SellerPassword = "",
  [string]$SampleImage = ""
)

$ErrorActionPreference = "Continue"

function Step($name, $block) {
  Write-Host "`n=== $name ===" -ForegroundColor Cyan
  try {
    & $block
  } catch {
    Write-Host ("FAILED: " + $_.Exception.Message) -ForegroundColor Red
  }
}

Step "1. Negative Test: Unauthenticated /api/ai/health -> 401" {
  try {
    Invoke-WebRequest -Uri "$BaseUrl/api/ai/health" -Method Get -TimeoutSec 10 | Out-Null
    Write-Host "UNEXPECTED 200" -ForegroundColor Red
  } catch {
    Write-Host ("HTTP " + $_.Exception.Response.StatusCode.value__ + " (expected 401)")
  }
}

if (-not $SellerEmail -or -not $SellerPassword) {
  Write-Host "`nPass -SellerEmail and -SellerPassword to run authenticated AI smoke tests." -ForegroundColor Yellow
  exit 0
}

$loginBody = @{ email = $SellerEmail; password = $SellerPassword; role = "SELLER" } | ConvertTo-Json
$loginResp = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method Post -ContentType "application/json" -Body $loginBody -TimeoutSec 15
$token = $loginResp.accessToken
$headers = @{ Authorization = "Bearer $token" }

Step "2. Health Probe (/api/ai/health?probe=true)" {
  $r = Invoke-RestMethod -Uri "$BaseUrl/api/ai/health?probe=true" -Headers $headers -TimeoutSec 25
  $r | ConvertTo-Json -Depth 4
}

Step "3. Catalog Generation (Hinglish pottery)" {
  $body = @{
    transcript = "Jaipur blue pottery flower vase 10 inch haath se bana hua cobalt floral design"
    sourceLanguage = "hi"
    category = "pottery"
  } | ConvertTo-Json
  $r = Invoke-RestMethod -Uri "$BaseUrl/api/ai/catalog" -Method Post -Headers $headers -ContentType "application/json" -Body $body -TimeoutSec 35
  Write-Host ("dataOrigin=" + $r.dataOrigin + " titleEn=" + $r.catalog.en.title)
  Write-Host ("titleHi=" + $r.catalog.hi.title)
}

Step "4. Smart Pricing (Pottery)" {
  $body = @{
    category = "pottery"
    titleEn = "Jaipur Blue Pottery Vase"
    descriptionEn = "Hand-painted quartz glazed floral vase"
    materials = @("quartz", "ceramic")
    rawMaterialCost = 250
    laborHours = 8
    hourlyLaborRate = 65
    packagingCost = 60
    transportCost = 50
    desiredMarginPct = 35
    quantity = 1
  } | ConvertTo-Json
  $r = Invoke-RestMethod -Uri "$BaseUrl/api/ai/pricing" -Method Post -Headers $headers -ContentType "application/json" -Body $body -TimeoutSec 35
  Write-Host ("dataOrigin=" + $r.dataOrigin + " floor=" + $r.pricing.floorCost + " suggested=" + $r.pricing.suggestedPrice)
}

if ($SampleImage -and (Test-Path $SampleImage)) {
  Step "5. Analyze Image (/api/ai/analyze-image)" {
    curl.exe -s -X POST "$BaseUrl/api/ai/analyze-image" -H "Authorization: Bearer $token" -F "image=@$SampleImage" -F "categoryHint=pottery" -F "language=hi"
    Write-Host ""
  }
  Step "6. Enhance Image (/api/ai/enhance-image)" {
    curl.exe -s -X POST "$BaseUrl/api/ai/enhance-image" -H "Authorization: Bearer $token" -F "image=@$SampleImage" -F "backdrop=linen" -F "aspectRatio=1:1"
    Write-Host ""
  }
}

Step "7. Negative Test: Invalid upload -> 400" {
  $tmp = [System.IO.Path]::GetTempFileName() + ".txt"
  Set-Content $tmp "not an image"
  $out = curl.exe -s -o - -w "`nHTTP=%{http_code}" -X POST "$BaseUrl/api/ai/enhance-image" -H "Authorization: Bearer $token" -F "image=@$tmp"
  Remove-Item $tmp -ErrorAction SilentlyContinue
  Write-Host $out
}
