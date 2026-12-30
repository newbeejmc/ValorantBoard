# Windows-only image decode and offscreen compositing benchmark. No display or network.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$files = @(Get-ChildItem "$PSScriptRoot/assets" -Recurse -Filter '*.png')
if ($files.Count -ne 43) { throw 'Expected 43 images' }
function Measure-Scene([string]$Name, [scriptblock]$Draw, [int]$Count) {
    $times = foreach ($i in 1..($Count + 5)) {
        $clock = [System.Diagnostics.Stopwatch]::StartNew()
        & $Draw
        $clock.Stop()
        if ($i -gt 5) { $clock.Elapsed.TotalMilliseconds }
    }
    $ordered = @($times | Sort-Object)
    [pscustomobject]@{Test=$Name; Samples=$Count; MedianMs=[math]::Round($ordered[$Count/2-1],3); P95Ms=[math]::Round($ordered[[math]::Ceiling($Count*.95)-1],3)}
}
Measure-Scene 'Decode PNG x43' {
    foreach ($file in $files) {
        $bitmap = [Drawing.Bitmap]::new($file.FullName)
        try {
            $null = $bitmap.GetPixel(0,0)
            if ($bitmap.Width -ne $bitmap.Height) { throw $file.Name }
        } finally { $bitmap.Dispose() }
    }
} 20
$map = [Drawing.Bitmap]::new("$PSScriptRoot/assets/maps/bind.png")
$avatars = @(Get-ChildItem "$PSScriptRoot/assets/agents" -Filter *.png | Sort-Object Name | Select-Object -First 10 | ForEach-Object { [Drawing.Bitmap]::new($_.FullName) })
$cache = [Drawing.Bitmap]::new(1440,1440)
$target = [Drawing.Bitmap]::new(1440,1440)
$static = [Drawing.Graphics]::FromImage($cache)
$output = [Drawing.Graphics]::FromImage($target)
$pen = [Drawing.Pen]::new([Drawing.Color]::Coral,8)
$pen.EndCap = [Drawing.Drawing2D.LineCap]::ArrowAnchor
function Paint-Scene($g) {
    $g.Clear([Drawing.Color]::Black)
    $g.DrawImage($map,0,0,1440,1440)
    for ($j=0; $j -lt 10; $j++) {
        $g.DrawImage($avatars[$j],(120+($j%5)*270),(300+[math]::Floor($j/5)*600),84,84)
    }
    for ($j=0; $j -lt 100; $j++) {
        $x=80+($j*211%1150)
        $y=100+($j*97%1150)
        $g.DrawLine($pen,$x,$y,($x+105),($y+68))
    }
}
try {
    Paint-Scene $static
    $static.Dispose()
    Measure-Scene 'GDI+ repaint + preview' {
        Paint-Scene $output
        $output.DrawLine($pen,200,200,($i+300),700)
        $output.Flush()
    } 100
    Measure-Scene 'GDI+ cache + preview' {
        $output.DrawImageUnscaled($cache,0,0)
        $output.DrawLine($pen,200,200,($i+300),700)
        $output.Flush()
    } 100
} finally {
    foreach ($item in @($static,$output,$target,$cache,$pen,$map)+$avatars) { $item.Dispose() }
}
