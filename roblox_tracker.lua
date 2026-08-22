-- Roblox Activity Tracker
-- ใช้กับสภาพแวดล้อมที่อนุญาตให้ส่ง HTTP request ออกไปยัง API ของคุณ
-- เปลี่ยน API_URL และ API_KEY ก่อนใช้งาน

local Players = game:GetService("Players")
local MarketplaceService = game:GetService("MarketplaceService")

local player = Players.LocalPlayer
local API_URL = "https://roblox-activity-tracker.onrender.com"
local API_KEY = "f240cec736c0f9745939d5aea9469bc2"

local function requestJson(path, body)
    local payload = game:GetService("HttpService"):JSONEncode(body)

    local options = {
        Url = API_URL .. path,
        Method = "POST",
        Headers = {
            ["Content-Type"] = "application/json",
            ["x-tracker-key"] = API_KEY
        },
        Body = payload
    }

    -- เลือก request function ที่สภาพแวดล้อมของคุณรองรับ
    local fn = (syn and syn.request)
        or (http and http.request)
        or request
        or http_request

    if not fn then
        warn("ไม่พบ HTTP request function ใน environment นี้")
        return nil
    end

    local ok, response = pcall(fn, options)
    if not ok then
        warn("Request failed:", response)
        return nil
    end

    return response
end

local info
pcall(function()
    info = MarketplaceService:GetProductInfo(game.PlaceId)
end)

local gameName = (info and info.Name) or "Unknown Game"
local startedAt = os.time()

local startResponse = requestJson("/api/session/start", {
    userId = tostring(player.UserId),
    username = player.Name,
    placeId = tostring(game.PlaceId),
    gameName = gameName,
    startedAt = startedAt
})

local sessionId
if startResponse and startResponse.Body then
    local ok, data = pcall(function()
        return game:GetService("HttpService"):JSONDecode(startResponse.Body)
    end)
    if ok and data then
        sessionId = data.sessionId
    end
end

if not sessionId then
    warn("เริ่ม session ไม่สำเร็จ")
    return
end

local running = true

task.spawn(function()
    while running do
        task.wait(60)

        if not running then
            break
        end

        requestJson("/api/session/update", {
            sessionId = sessionId,
            userId = tostring(player.UserId),
            username = player.Name,
            gameName = gameName,
            duration = os.time() - startedAt
        })
    end
end)

game:BindToClose(function()
    running = false

    requestJson("/api/session/end", {
        sessionId = sessionId,
        userId = tostring(player.UserId),
        duration = os.time() - startedAt
    })
end)

print("Roblox Activity Tracker started:", gameName)
