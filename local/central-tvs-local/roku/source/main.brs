sub Main(args = invalid as dynamic)
    screen = CreateObject("roSGScreen")
    messagePort = CreateObject("roMessagePort")
    screen.SetMessagePort(messagePort)

    scene = screen.CreateScene("MainScene")
    appManager = CreateObject("roAppManager")
    exitCode = ""
    exitAt = ""
    if GetInterface(args, "ifAssociativeArray") <> invalid
        if args.DoesExist("lastExitOrTerminationReason") then exitCode = args.lastExitOrTerminationReason.ToStr()
    end if
    previousExit = appManager.GetLastExitInfo()
    if GetInterface(previousExit, "ifAssociativeArray") <> invalid
        if previousExit.DoesExist("exit_code") then exitCode = previousExit.exit_code.ToStr()
        if previousExit.DoesExist("timestamp") then exitAt = previousExit.timestamp.ToStr()
    end if
    scene.AddFields({ lastExitCode: exitCode, lastExitAt: exitAt, screensaverMinutes: appManager.GetScreensaverTimeout() })
    print "[central-tv] previous-exit: "; exitCode; " at "; exitAt
    screen.Show()

    while true
        message = Wait(0, messagePort)
        if Type(message) = "roSGScreenEvent"
            if message.IsScreenClosed()
                return
            end if
        end if
    end while
end sub
