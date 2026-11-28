param(
    [Parameter(Mandatory = $true)][ValidateSet('read', 'write')][string]$Mode,
    [Parameter(Mandatory = $true)][string]$DocumentPath,
    [Parameter(Mandatory = $true)][string]$ParagraphsPath
)

$ErrorActionPreference = 'Stop'
$utf8 = [Text.UTF8Encoding]::new($false)
$word = $null
$document = $null
$originalUpdateLinks = $null
$exitCode = 10

function Get-ParagraphContent($Range) {
    return ([string]$Range.Text).TrimEnd([char]13, [char]7)
}

function Test-EditableParagraph($Range, [string]$Text) {
    return $document.ProtectionType -eq -1 `
        -and $Range.InlineShapes.Count -eq 0 `
        -and $Range.Fields.Count -eq 0 `
        -and $Range.Hyperlinks.Count -eq 0 `
        -and $Text -notmatch '[\x00-\x08\x0a\x0c-\x1f]'
}

function Set-ParagraphContent($Range, [string]$Original, [string]$Updated) {
    if ($Original -ceq $Updated) { return }

    # Preserve surrounding runs and leave Word's paragraph and cell marks alone.
    $prefix = 0
    $sharedLength = [Math]::Min($Original.Length, $Updated.Length)
    while ($prefix -lt $sharedLength -and $Original[$prefix] -ceq $Updated[$prefix]) { $prefix++ }
    if ($prefix -gt 0 -and [char]::IsHighSurrogate($Original[$prefix - 1])) { $prefix-- }

    $suffix = 0
    while ($suffix -lt ($sharedLength - $prefix) -and $Original[$Original.Length - $suffix - 1] -ceq $Updated[$Updated.Length - $suffix - 1]) { $suffix++ }
    if ($suffix -gt 0 -and [char]::IsLowSurrogate($Original[$Original.Length - $suffix])) { $suffix-- }

    $change = $document.Range(($Range.Start + $prefix), ($Range.Start + $Original.Length - $suffix))
    $change.Text = $Updated.Substring($prefix, $Updated.Length - $prefix - $suffix)
}

try {
    $word = New-Object -ComObject Word.Application
    if ($word.Documents.Count -ne 0) {
        $word = $null
        exit 10
    }
    $word.Visible = $false
    $word.DisplayAlerts = 0
    $word.AutomationSecurity = 3 # msoAutomationSecurityForceDisable
    $originalUpdateLinks = $word.Options.UpdateLinksAtOpen
    $word.Options.UpdateLinksAtOpen = $false

    $exitCode = 11
    $noPassword = [Guid]::NewGuid().ToString()
    $missing = [Type]::Missing
    $document = $word.Documents.OpenNoRepairDialog($DocumentPath, $false, ($Mode -eq 'read'), $false,
        $noPassword, $noPassword, $false, $noPassword, $noPassword, $missing, $missing, $false)
    if ($document.SaveFormat -ne 0) { exit 11 } # Word 97-2003 binary document

    if ($Mode -eq 'read') {
        $paragraphs = @(
            for ($index = 1; $index -le $document.Paragraphs.Count; $index++) {
                $range = $document.Paragraphs.Item($index).Range
                $text = Get-ParagraphContent $range
                $editable = Test-EditableParagraph $range $text
                @{
                    index = $index
                    text = $text.Replace([char]11, [char]10) -replace '[\x00-\x08\x0c-\x1f]', ''
                    editable = $editable
                }
            }
        )
        [IO.File]::WriteAllText($ParagraphsPath, (ConvertTo-Json -InputObject $paragraphs -Depth 3 -Compress), $utf8)
    } else {
        $exitCode = 12
        if ($document.ReadOnly) { exit 12 }
        $changes = [IO.File]::ReadAllText($ParagraphsPath, $utf8) | ConvertFrom-Json
        foreach ($item in ($changes | Sort-Object -Property index -Descending)) {
            $range = $document.Paragraphs.Item([int]$item.index).Range
            $text = Get-ParagraphContent $range
            if (-not (Test-EditableParagraph $range $text)) { exit 12 }
            Set-ParagraphContent $range $text (([string]$item.text).Replace([char]10, [char]11))
        }
        $exitCode = 13
        $document.Save()
    }
    $exitCode = 0
} catch {
    # The caller maps this stage to a public error without leaking document text.
} finally {
    if ($null -ne $document) { try { $document.Close(0) } catch {} }
    if ($null -ne $word) {
        if ($null -ne $originalUpdateLinks) { try { $word.Options.UpdateLinksAtOpen = $originalUpdateLinks } catch {} }
        try { $word.Quit(0) } catch {}
    }
}
exit $exitCode
