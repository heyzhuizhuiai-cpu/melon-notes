# 把「錄音原檔/」裡的後龍錄音轉成網站用的循環 mp3，並接上網站。
# 用法：powershell -ExecutionPolicy Bypass -File tools\import-audio.ps1
#   -Length 30   每段大約幾秒（預設 30）
#   -Fade 2      頭尾交叉淡化幾秒，讓循環接縫聽不出來（預設 2）
# 檔名開頭用代號（s1_外埔.m4a）或包含聲音名稱（外埔海風.m4a）就認得；同一段有多個檔用最新的。
# 檔名加 @秒數 可指定從第幾秒開始用：s5_車站@12.mp4
param([string]$Site = (Split-Path -Parent $PSScriptRoot), [double]$Length = 30, [double]$Fade = 2)
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding $false

# 找 ffmpeg
$ff = Get-Command ffmpeg -ErrorAction SilentlyContinue
if (-not $ff) { $ff = Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages" -Recurse -Filter ffmpeg.exe -ErrorAction SilentlyContinue | Select-Object -First 1 }
if (-not $ff) { Write-Host '找不到 ffmpeg。請先安裝：winget install Gyan.FFmpeg' -ForegroundColor Red; exit 1 }
$ffmpeg = if ($ff.Source) { $ff.Source } else { $ff.FullName }
$ffprobe = Join-Path (Split-Path $ffmpeg) 'ffprobe.exe'

$raw = Join-Path $Site '錄音原檔'
$out = Join-Path $Site 'audio'
$dataPath = Join-Path $Site 'js\data.js'
$swPath = Join-Path $Site 'sw.js'
New-Item -ItemType Directory -Force $raw, $out | Out-Null

$data = [IO.File]::ReadAllText($dataPath, $utf8)
$sounds = [regex]::Matches($data, "\{ id: '(s\d+)',(?: src: '[^']*',)? name: '([^']+)'") | ForEach-Object { @{ id = $_.Groups[1].Value; name = $_.Groups[2].Value } }
$exts = '.m4a', '.mp3', '.wav', '.aac', '.ogg', '.flac', '.opus', '.amr', '.caf', '.mp4', '.mov', '.3gp', '.webm'
$files = @(Get-ChildItem $raw -File | Where-Object { $exts -contains $_.Extension.ToLower() })
Write-Host "錄音原檔：$($files.Count) 個檔案`n"

foreach ($s in $sounds) {
  $id = $s.id; $name = $s.name
  $f = $files | Where-Object { $_.BaseName -match "^(?i)$id(?!\d)" -or $_.BaseName -like "*$name*" } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $f) { Write-Host ("{0} {1}：沒有錄音，繼續用合成音" -f $id, $name) -ForegroundColor DarkGray; continue }

  $ss = 1.0   # 預設跳過第 1 秒（按下錄音的雜音）
  if ($f.BaseName -match '@(\d+(?:\.\d+)?)') { $ss = [double]$Matches[1] }
  $dur = [double](& $ffprobe -v error -show_entries format=duration -of csv=p=0 $f.FullName)
  $avail = $dur - $ss - 0.5   # 也丟掉最後半秒（按停止的雜音）
  if ($avail -lt 6) { Write-Host ("{0} {1}：{2} 太短（可用 {3:N1} 秒，至少要 6 秒），略過" -f $id, $name, $f.Name, $avail) -ForegroundColor Yellow; continue }
  $x = [Math]::Min($Fade, $avail / 4)
  $L = [Math]::Min($Length + $x, $avail)
  $inv = [Globalization.CultureInfo]::InvariantCulture
  $xs = $x.ToString('0.###', $inv); $Ls = $L.ToString('0.###', $inv); $sss = $ss.ToString('0.###', $inv)
  # 取 L 秒 → 去低頻轟聲、音量標準化 → 把開頭 x 秒疊到結尾（交叉淡化）＝ 頭尾接得起來的循環
  $fc = "[0:a]atrim=0:$Ls,asetpts=PTS-STARTPTS,highpass=f=50,loudnorm=I=-18:TP=-2:LRA=11,aresample=44100,asplit[p][q];" +
        "[p]atrim=0:$xs,asetpts=PTS-STARTPTS[a];[q]atrim=start=$xs,asetpts=PTS-STARTPTS[b];[b][a]acrossfade=d=${xs}:c1=tri:c2=tri[o]"
  $dst = Join-Path $out "$id.mp3"
  & $ffmpeg -y -hide_banner -loglevel error -ss $sss -i $f.FullName -vn -filter_complex $fc -map '[o]' -ac 1 -c:a libmp3lame -b:a 96k $dst
  if ($LASTEXITCODE -ne 0) { Write-Host ("{0} {1}：{2} 轉檔失敗" -f $id, $name, $f.Name) -ForegroundColor Red; continue }
  Write-Host ("{0} {1}：{2} → audio/{0}.mp3（{3:N0} 秒，{4:N0} KB）" -f $id, $name, $f.Name, ($L - $x), ((Get-Item $dst).Length / 1KB)) -ForegroundColor Green
}

# data.js：audio/ 裡有檔的聲音加上 src，沒有的拿掉
$have = @()
foreach ($s in $sounds) {
  $id = $s.id; $has = Test-Path (Join-Path $out "$id.mp3")
  $src = if ($has) { " src: 'audio/$id.mp3'," } else { '' }
  $data = [regex]::Replace($data, "\{ id: '$id',(?: src: '[^']*',)?", "{ id: '$id',$src")
  if ($has) { $have += "'./audio/$id.mp3'" }
}
[IO.File]::WriteAllText($dataPath, $data, $utf8)

# sw.js：離線快取清單＋VERSION
$sw = [IO.File]::ReadAllText($swPath, $utf8)
$sw = [regex]::Replace($sw, 'const AUDIO = \[[^\]]*\];', "const AUDIO = [$($have -join ', ')];")
$sw = [regex]::Replace($sw, "const VERSION = '[^']*';", "const VERSION = 'mn-rec-$(Get-Date -Format yyyyMMdd-HHmm)';")
[IO.File]::WriteAllText($swPath, $sw, $utf8)

Write-Host "`n完成：$($have.Count) / $($sounds.Count) 段已換成實地錄音。data.js 和 sw.js（VERSION）已更新。"
Write-Host "先在本機聽聽看，沒問題再到自己的終端機上傳：" -ForegroundColor Cyan
Write-Host "  cd `"$Site`""
Write-Host "  git add audio js/data.js sw.js"
Write-Host "  git commit -m `"換上後龍實地錄音`""
Write-Host "  git push"
