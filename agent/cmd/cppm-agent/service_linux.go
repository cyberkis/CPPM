//go:build linux

package main

import (
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"text/template"

	"github.com/cppm/agent/internal/config"
)

const systemdUnit = `[Unit]
Description=cPPM On-Premises Agent for Symantec DLP
After=network.target

[Service]
Type=simple
ExecStart={{.ExePath}} --daemon --config {{.ConfigPath}}
Restart=on-failure
RestartSec=30
StandardOutput=journal
StandardError=journal
SyslogIdentifier=cppm-agent
WorkingDirectory={{.WorkDir}}

[Install]
WantedBy=multi-user.target
`

func installService(cfg *config.Config) error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	exeAbs, _ := filepath.Abs(exe)
	configAbs, _ := filepath.Abs(*flagConfig)
	workDir    := filepath.Dir(exeAbs)

	unitPath := "/etc/systemd/system/cppm-agent.service"
	f, err   := os.Create(unitPath)
	if err != nil {
		return fmt.Errorf("create unit file (need root?): %w", err)
	}
	defer f.Close()

	t := template.Must(template.New("unit").Parse(systemdUnit))
	t.Execute(f, map[string]string{
		"ExePath":    exeAbs,
		"ConfigPath": configAbs,
		"WorkDir":    workDir,
	})

	cmds := [][]string{
		{"systemctl", "daemon-reload"},
		{"systemctl", "enable", "cppm-agent"},
		{"systemctl", "start",  "cppm-agent"},
	}
	for _, c := range cmds {
		out, err := exec.Command(c[0], c[1:]...).CombinedOutput()
		if err != nil {
			return fmt.Errorf("%v failed: %s", c, out)
		}
	}
	log.Printf("✅ Service installed and started. Check status with: systemctl status cppm-agent")
	return nil
}

func uninstallService() error {
	cmds := [][]string{
		{"systemctl", "stop",    "cppm-agent"},
		{"systemctl", "disable", "cppm-agent"},
	}
	for _, c := range cmds {
		exec.Command(c[0], c[1:]...).Run()
	}
	os.Remove("/etc/systemd/system/cppm-agent.service")
	exec.Command("systemctl", "daemon-reload").Run()
	log.Println("✅ Service uninstalled.")
	return nil
}
